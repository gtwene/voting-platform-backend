// ============================================
// routes/admin.routes.js
// Administrator Dashboard Routes
// ============================================

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/rbac.middleware');

// All routes require authentication and ADMINISTRATOR role
router.use(authMiddleware);
router.use(checkRole('ADMINISTRATOR'));

// Contest routes
router.get('/contests', adminController.getContests);
router.get('/contests/:id', adminController.getContest);
router.patch('/contests/:id/pause', adminController.pauseContest);
router.patch('/contests/:id/resume', adminController.resumeContest);
router.patch('/contests/:id/toggle-results', adminController.toggleResults);
router.patch('/contests/:id/schedule-end', adminController.scheduleEnd);

// Analytics routes
router.get('/contests/:contestId/analytics', adminController.getAnalytics);

module.exports = router;
