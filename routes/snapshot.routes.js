const express = require('express');
const router  = express.Router();
const SnapshotController = require('../controllers/snapshot.controller');
const { protect }        = require('../middlewares/auth.middlewares');
const { isSuperAdmin }   = require('../middlewares/role.middleware');

// All snapshot routes require Super Admin
router.use(protect);
router.use(isSuperAdmin);

// Overview — all contests with snapshot counts
router.get('/', SnapshotController.getOverview);

// List snapshots for a specific contest
router.get('/contest/:contestId', SnapshotController.getSnapshots);

// Get single snapshot with full data
router.get('/:id', SnapshotController.getSnapshot);

// Manually take a snapshot for a contest
router.post('/contest/:contestId', SnapshotController.takeSnapshot);

// Restore a snapshot
router.post('/:id/restore', SnapshotController.restoreSnapshot);

// Delete a snapshot
router.delete('/:id', SnapshotController.deleteSnapshot);

module.exports = router;