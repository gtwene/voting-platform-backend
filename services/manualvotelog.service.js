const prisma = require('../config/database');
const { USER_ROLES } = require('../config/constants');

class ManualVoteLogService {

  /**
   * Add manual vote — creates Vote + ManualVoteLog atomically
   */
  static async addManualVote(addedByUserId, userRole, voteData) {
    const { contestId, categoryId, contestantId, voteCount = 1 } = voteData;

    // Verify contest access
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: { id: contestId, userId: addedByUserId },
      });
      if (!contest) throw new Error('Contest not found or you do not have access');
    }

    // Verify category belongs to contest
    const category = await prisma.category.findFirst({
      where: { id: categoryId, contestId },
    });
    if (!category) throw new Error('Category not found in this contest');

    // Verify contestant belongs to category
    const contestant = await prisma.contestant.findFirst({
      where: { id: contestantId, categoryId },
    });
    if (!contestant) throw new Error('Contestant not found in this category');

    const result = await prisma.$transaction(async (tx) => {
      // Create the vote record
      const vote = await tx.vote.create({
        data: {
          contestId,
          categoryId,
          contestantId,
          userId: addedByUserId,
          voteCount: parseInt(voteCount),
          status: 'COMPLETED',
          isManual: true,
          voterName: `Manual by Admin`,
        },
        include: {
          contestant: { select: { id: true, name: true, photo: true } },
          category:   { select: { id: true, name: true } },
          contest:    { select: { id: true, title: true } },
        },
      });

      // Increment contestant vote count
      await tx.contestant.update({
        where: { id: contestantId },
        data: { voteCount: { increment: parseInt(voteCount) } },
      });

      // Create audit log
      const log = await tx.manualVoteLog.create({
        data: {
          contestId,
          categoryId,
          contestantId,
          voteId:    vote.id,
          voteCount: parseInt(voteCount),
          addedBy:   addedByUserId,
        },
        include: {
          addedByUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          contestant: { select: { id: true, name: true, photo: true } },
          category:   { select: { id: true, name: true } },
          contest:    { select: { id: true, title: true } },
        },
      });

      return { vote, log };
    });

    return result;
  }

  /**
   * Reverse a manual vote — voids the vote, recalculates voteCount
   */
  static async reverseManualVote(logId, reversedByUserId, userRole, reversalNote = null) {
    const log = await prisma.manualVoteLog.findUnique({
      where: { id: logId },
      include: {
        contest:    { select: { id: true, userId: true, title: true } },
        contestant: { select: { id: true, name: true } },
      },
    });

    if (!log) throw new Error('Manual vote log not found');
    if (log.isReversed) throw new Error('This manual vote has already been reversed');

    // Access check
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      if (log.contest.userId !== reversedByUserId) {
        throw new Error('You do not have access to reverse this vote');
      }
    }

    await prisma.$transaction(async (tx) => {
      // Mark log as reversed
      await tx.manualVoteLog.update({
        where: { id: logId },
        data: {
          isReversed:   true,
          reversedBy:   reversedByUserId,
          reversedAt:   new Date(),
          reversalNote: reversalNote || null,
        },
      });

      // Delete the linked vote record if it exists
      if (log.voteId) {
        await tx.payment.deleteMany({ where: { voteId: log.voteId } });
        await tx.vote.delete({ where: { id: log.voteId } }).catch(() => {
          // Vote may have already been deleted — that's fine
        });
      }

      // Recalculate contestant vote count from remaining completed votes
      const realCount = await tx.vote.aggregate({
        where: { contestantId: log.contestantId, status: 'COMPLETED' },
        _sum: { voteCount: true },
      });

      await tx.contestant.update({
        where: { id: log.contestantId },
        data: { voteCount: realCount._sum.voteCount || 0 },
      });
    });

    return {
      message: `Successfully reversed ${log.voteCount} manual vote(s) for ${log.contestant.name}`,
      logId,
      contestantId: log.contestantId,
      votesRemoved: log.voteCount,
    };
  }

  /**
   * Get manual vote logs for a contest
   */
  static async getManualVoteLogs(contestId, userId, userRole, filters = {}) {
    // Access check
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: { id: contestId, userId },
      });
      if (!contest) throw new Error('Contest not found or you do not have access');
    }

    const { contestantId, isReversed, page = 1, pageSize = 50 } = filters;
    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = { contestId };
    if (contestantId)              where.contestantId = contestantId;
    if (isReversed !== undefined)  where.isReversed   = isReversed === 'true' || isReversed === true;

    const [logs, total] = await Promise.all([
      prisma.manualVoteLog.findMany({
        where,
        include: {
          addedByUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          reversedByUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          contestant: { select: { id: true, name: true, photo: true } },
          category:   { select: { id: true, name: true } },
          contest:    { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.manualVoteLog.count({ where }),
    ]);

    // Summary stats
    const summary = await prisma.manualVoteLog.aggregate({
      where: { contestId },
      _sum: { voteCount: true },
    });

    const activeSummary = await prisma.manualVoteLog.aggregate({
      where: { contestId, isReversed: false },
      _sum: { voteCount: true },
    });

    const reversedSummary = await prisma.manualVoteLog.aggregate({
      where: { contestId, isReversed: true },
      _sum: { voteCount: true },
    });

    return {
      logs,
      pagination: {
        page:       parseInt(page),
        pageSize:   take,
        total,
        totalPages: Math.ceil(total / take),
      },
      summary: {
        totalManualVotes:    summary._sum.voteCount      || 0,
        activeManualVotes:   activeSummary._sum.voteCount   || 0,
        reversedManualVotes: reversedSummary._sum.voteCount || 0,
      },
    };
  }

  /**
   * Get all manual vote logs (Super Admin — across all contests)
   */
  static async getAllManualVoteLogs(filters = {}) {
    const { contestId, isReversed, page = 1, pageSize = 50 } = filters;
    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = {};
    if (contestId)             where.contestId = contestId;
    if (isReversed !== undefined) where.isReversed = isReversed === 'true' || isReversed === true;

    const [logs, total] = await Promise.all([
      prisma.manualVoteLog.findMany({
        where,
        include: {
          addedByUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          reversedByUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          contestant: { select: { id: true, name: true, photo: true } },
          category:   { select: { id: true, name: true } },
          contest:    { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.manualVoteLog.count({ where }),
    ]);

    return {
      logs,
      pagination: {
        page:       parseInt(page),
        pageSize:   take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }
}

module.exports = ManualVoteLogService;