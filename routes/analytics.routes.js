// ============================================
// routes/analytics.routes.js
// Analytics Routes
// ============================================

const express = require('express');
const router = express.Router();
const AnalyticsController = require('../controllers/analytics.controller');
const { protect } = require('../middlewares/auth.middlewares'); // ✅ Fixed path
const { isCompanyAdmin, isSuperAdmin } = require('../middlewares/role.middleware'); // ✅ Fixed path

// ✅ Global analytics - Super Admin only
router.get(
  '/global',
  protect,
  isSuperAdmin,
  AnalyticsController.getGlobalAnalytics
);

// ✅ Contest analytics - Company Admin and above
router.get(
  '/contests/:contestId/analytics',
  protect,
  isCompanyAdmin,
  AnalyticsController.getContestAnalytics
);

router.get(
  '/contests/:contestId/analytics/daily',
  protect,
  isCompanyAdmin,
  AnalyticsController.getDailyAnalytics
);

router.get(
  '/contests/:contestId/analytics/payments',
  protect,
  isCompanyAdmin,
  AnalyticsController.getPaymentAnalytics
);

router.get(
  '/contests/:contestId/voters',
  protect,
  isCompanyAdmin,
  AnalyticsController.getVoterHistory
);

router.get(
  '/contests/:contestId/voters/statistics',
  protect,
  isCompanyAdmin,
  AnalyticsController.getVoterStatistics
);

module.exports = router;