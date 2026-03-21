const prisma = require('../config/database');

class SnapshotService {

  // ── Take a snapshot for one contest ──────────────────────────────────────
  static async takeSnapshot(contestId, options = {}) {
    const { takenBy = null, isAutomatic = true, note = null, label = null } = options;

    // Get all contestants across all categories for this contest
    const categories = await prisma.category.findMany({
      where: { contestId },
      include: {
        contestants: {
          select: { id: true, name: true, voteCount: true, categoryId: true },
        },
      },
      orderBy: { order: 'asc' },
    });

    if (categories.length === 0) return null;

    // Build snapshot data
    const data = categories.flatMap(cat =>
      cat.contestants.map(c => ({
        contestantId:  c.id,
        contestantName: c.name,
        categoryId:    cat.id,
        categoryName:  cat.name,
        voteCount:     c.voteCount,
      }))
    );

    // Generate label
    const now        = new Date();
    const dateStr    = now.toISOString().replace('T', ' ').substring(0, 16);
    const autoLabel  = label || (isAutomatic ? `Hourly — ${dateStr}` : `Manual — ${dateStr}`);

    const snapshot = await prisma.voteSnapshot.create({
      data: {
        contestId,
        label:       autoLabel,
        takenBy:     takenBy || null,
        isAutomatic,
        note:        note || null,
        data,
      },
    });

    return snapshot;
  }

  // ── Take hourly snapshots for ALL active contests ─────────────────────────
  static async takeHourlySnapshots() {
    const activeContests = await prisma.contest.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, title: true },
    });

    const results = await Promise.allSettled(
      activeContests.map(c => SnapshotService.takeSnapshot(c.id, { isAutomatic: true }))
    );

    const succeeded = results.filter(r => r.status === 'fulfilled' && r.value).length;
    const failed    = results.filter(r => r.status === 'rejected').length;

    console.log(`✅ Snapshots taken: ${succeeded} succeeded, ${failed} failed`);
    return { succeeded, failed, total: activeContests.length };
  }

  // ── Get all snapshots for a contest ──────────────────────────────────────
  static async getSnapshots(contestId, filters = {}) {
    const { page = 1, pageSize = 20 } = filters;
    const skip = (page - 1) * pageSize;

    const [snapshots, total] = await Promise.all([
      prisma.voteSnapshot.findMany({
        where: { contestId },
        orderBy: { takenAt: 'desc' },
        skip,
        take: parseInt(pageSize),
        select: {
          id: true, label: true, takenBy: true, takenAt: true,
          isAutomatic: true, note: true,
          // Don't return full data in list — too large
          data: false,
        },
      }),
      prisma.voteSnapshot.count({ where: { contestId } }),
    ]);

    // Get takenBy user names
    const userIds = [...new Set(snapshots.map(s => s.takenBy).filter(Boolean))];
    const users   = userIds.length > 0
      ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, firstName: true, lastName: true, email: true } })
      : [];
    const userMap = new Map(users.map(u => [u.id, u]));

    const enriched = snapshots.map(s => ({
      ...s,
      takenByUser: s.takenBy ? userMap.get(s.takenBy) || null : null,
    }));

    return {
      snapshots: enriched,
      pagination: { page: parseInt(page), pageSize: parseInt(pageSize), total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  // ── Get a single snapshot with full data ─────────────────────────────────
  static async getSnapshotById(snapshotId) {
    const snapshot = await prisma.voteSnapshot.findUnique({
      where: { id: snapshotId },
    });
    if (!snapshot) throw new Error('Snapshot not found');
    return snapshot;
  }

  // ── Restore a snapshot ────────────────────────────────────────────────────
  // Sets contestant.voteCount back to the values stored in the snapshot.
  // Does NOT delete or modify any Vote/Payment records.
  static async restoreSnapshot(snapshotId, restoredByUserId) {
    const snapshot = await prisma.voteSnapshot.findUnique({
      where: { id: snapshotId },
    });
    if (!snapshot) throw new Error('Snapshot not found');

    const data = snapshot.data; // Array of { contestantId, voteCount, ... }

    // Before restoring, take a "before restore" snapshot so we can undo
    await SnapshotService.takeSnapshot(snapshot.contestId, {
      takenBy:     restoredByUserId,
      isAutomatic: false,
      label:       `Before Restore — ${new Date().toISOString().replace('T', ' ').substring(0, 16)}`,
      note:        `Auto-saved before restoring snapshot: "${snapshot.label}"`,
    });

    // Restore each contestant's voteCount in a transaction
    await prisma.$transaction(
      data.map(entry =>
        prisma.contestant.update({
          where: { id: entry.contestantId },
          data:  { voteCount: entry.voteCount },
        })
      )
    );

    return {
      message:       `Restored ${data.length} contestants to snapshot "${snapshot.label}"`,
      snapshotLabel: snapshot.label,
      takenAt:       snapshot.takenAt,
      contestantsRestored: data.length,
    };
  }

  // ── Delete old snapshots (keep last 168 per contest = 7 days of hourly) ──
  static async pruneOldSnapshots() {
    const contests = await prisma.contest.findMany({ select: { id: true } });

    for (const contest of contests) {
      const snapshots = await prisma.voteSnapshot.findMany({
        where: { contestId: contest.id, isAutomatic: true },
        orderBy: { takenAt: 'desc' },
        select: { id: true },
      });

      // Keep 168 (7 days × 24 hours), delete the rest
      if (snapshots.length > 168) {
        const toDelete = snapshots.slice(168).map(s => s.id);
        await prisma.voteSnapshot.deleteMany({ where: { id: { in: toDelete } } });
      }
    }
  }

  // ── Get contests with snapshot counts (for overview page) ─────────────────
  static async getContestsWithSnapshotCounts() {
    const contests = await prisma.contest.findMany({
      select: {
        id: true, title: true, status: true,
        _count: { select: { snapshots: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get latest snapshot per contest
    const latest = await Promise.all(
      contests.map(c =>
        prisma.voteSnapshot.findFirst({
          where:   { contestId: c.id },
          orderBy: { takenAt: 'desc' },
          select:  { takenAt: true, label: true },
        })
      )
    );

    return contests.map((c, i) => ({
      ...c,
      snapshotCount: c._count.snapshots,
      latestSnapshot: latest[i],
    }));
  }
}

module.exports = SnapshotService;