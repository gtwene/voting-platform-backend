/**
 * Add these routes into your existing vote.routes.js
 * inside the protected section (after router.use(protect) and router.use(isCompanyAdmin))
 * 
 * Also add at the top:
 *   const ManualVoteLogController = require('../controllers/manualVoteLog.controller');
 *   const { isSuperAdmin } = require('../middlewares/role.middleware');  // if you have it
 */

// ─── Manual Vote Log Routes ───────────────────────────────────────────────────

/**
 * @route   POST /api/votes/manual
 * @desc    Add manual vote (replaces old VoteController.addManualVote)
 * @access  Company Admin / Super Admin
 */
router.post(
  '/manual',
  ManualVoteLogController.addManualVote
);

/**
 * @route   GET /api/votes/manual-logs
 * @desc    Get ALL manual vote logs across all contests (Super Admin only)
 * @access  Super Admin
 */
router.get(
  '/manual-logs',
  ManualVoteLogController.getAllManualVoteLogs
);

/**
 * @route   GET /api/votes/manual-logs/contest/:contestId
 * @desc    Get manual vote logs for a specific contest
 * @access  Company Admin (own contests) / Super Admin
 */
router.get(
  '/manual-logs/contest/:contestId',
  ManualVoteLogController.getManualVoteLogs
);

/**
 * @route   POST /api/votes/manual-logs/:logId/reverse
 * @desc    Reverse a manual vote
 * @access  Company Admin (own contests) / Super Admin
 */
router.post(
  '/manual-logs/:logId/reverse',
  ManualVoteLogController.reverseManualVote
);