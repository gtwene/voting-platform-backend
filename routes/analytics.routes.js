// ============================================
// routes/company/analytics.routes.js
// Analytics Routes for Company Users
// ============================================

const express = require('express');
const router = express.Router();
const analyticsController = require('../../controllers/analytics.controller');
const { authMiddleware } = require('../../middleware/auth.middleware');
const { checkRole } = require('../../middleware/rbac.middleware');

// All routes require authentication
router.use(authMiddleware);
router.use(checkRole(['COMPANY_ADMIN', 'ADMINISTRATOR']));

// Contest analytics routes
router.get('/contests/:contestId/analytics', analyticsController.getContestAnalytics);
router.get('/contests/:contestId/analytics/daily', analyticsController.getDailyAnalytics);
router.get('/contests/:contestId/analytics/payments', analyticsController.getPaymentAnalytics);
router.get('/contests/:contestId/voters', analyticsController.getVoterHistory);
router.get('/contests/:contestId/voters/statistics', analyticsController.getVoterStatistics);

module.exports = router;