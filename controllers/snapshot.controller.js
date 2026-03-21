const SnapshotService = require('../services/snapshot.service');
const prisma = require('../config/database');

class SnapshotController {

  // GET /api/snapshots — overview of all contests with snapshot counts
  static async getOverview(req, res) {
    try {
      const data = await SnapshotService.getContestsWithSnapshotCounts();
      return res.json({ success: true, data });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // GET /api/snapshots/contest/:contestId — list snapshots for a contest
  static async getSnapshots(req, res) {
    try {
      const { contestId } = req.params;
      const { page = 1, pageSize = 20 } = req.query;
      const data = await SnapshotService.getSnapshots(contestId, { page, pageSize });
      return res.json({ success: true, ...data });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // GET /api/snapshots/:id — get single snapshot with full data
  static async getSnapshot(req, res) {
    try {
      const snapshot = await SnapshotService.getSnapshotById(req.params.id);
      return res.json({ success: true, data: snapshot });
    } catch (err) {
      return res.status(err.message === 'Snapshot not found' ? 404 : 500)
        .json({ success: false, message: err.message });
    }
  }

  // POST /api/snapshots/contest/:contestId — manually take a snapshot
  static async takeSnapshot(req, res) {
    try {
      const { contestId } = req.params;
      const { note } = req.body;
      const snapshot = await SnapshotService.takeSnapshot(contestId, {
        takenBy:     req.user.id,
        isAutomatic: false,
        note:        note || null,
      });
      if (!snapshot) {
        return res.status(400).json({ success: false, message: 'No categories/contestants found for this contest' });
      }
      return res.status(201).json({ success: true, data: snapshot, message: 'Snapshot taken successfully' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // POST /api/snapshots/:id/restore — restore a snapshot
  static async restoreSnapshot(req, res) {
    try {
      const result = await SnapshotService.restoreSnapshot(req.params.id, req.user.id);
      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(err.message === 'Snapshot not found' ? 404 : 500)
        .json({ success: false, message: err.message });
    }
  }

  // DELETE /api/snapshots/:id — delete a single snapshot
  static async deleteSnapshot(req, res) {
    try {
      await prisma.voteSnapshot.delete({ where: { id: req.params.id } });
      return res.json({ success: true, message: 'Snapshot deleted' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

module.exports = SnapshotController;