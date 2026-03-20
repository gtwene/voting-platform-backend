const express = require('express');
const router = express.Router();
const VoteController = require('../controllers/vote.controller');
const ManualVoteLogController = require('../controllers/manualvotelog.controller'); // ← ADD
const { protect, optionalAuth } = require('../middlewares/auth.middlewares');
const { isCompanyAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');

/**
 * ============================================
 * PUBLIC ROUTES
 * Keep these minimal — only truly public endpoints
 * ============================================
 */

/**
 * @route   POST /api/votes/cast
 * @desc    Cast vote (public or authenticated)
 * @access  Public
 */
router.post(
  '/cast',
  optionalAuth,
  validators.castVote,
  validate,
  VoteController.castVote
);

/**
 * ============================================
 * PROTECTED ROUTES
 * ALL other routes require authentication.
 * IMPORTANT: router.use(protect) must come before
 * any /:id wildcard to avoid swallowing named routes.
 * ============================================
 */
router.use(protect);
router.use(isCompanyAdmin);

// ─── Manual vote log routes ───────────────────────────────────────────────────
// These MUST be defined before /:id to avoid being caught by the wildcard

/**
 * @route   POST /api/votes/manual
 * @desc    Add manual vote (logged for audit)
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

// ─── Contest-scoped vote routes ───────────────────────────────────────────────

/**
 * @route   GET /api/votes/contest/:contestId/stats
 * @access  Company Admin (own contests) / Super Admin
 */
router.get(
  '/contest/:contestId/stats',
  validators.contestIdParam,
  validate,
  VoteController.getVotingStats
);

/**
 * @route   GET /api/votes/contest/:contestId/daily
 * @access  Company Admin (own contests) / Super Admin
 */
router.get(
  '/contest/:contestId/daily',
  validators.contestIdParam,
  validate,
  VoteController.getDailyVotes
);

/**
 * @route   POST /api/votes/contest/:contestId/recalculate
 * @desc    Recalculate all contestant vote counts (fix drift without deleting)
 * @access  Company Admin / Super Admin
 */
router.post(
  '/contest/:contestId/recalculate',
  validators.contestIdParam,
  validate,
  VoteController.recalculateVoteCounts
);

/**
 * @route   GET /api/votes/contest/:contestId
 * @access  Company Admin (own contests) / Super Admin
 */
router.get(
  '/contest/:contestId',
  validators.contestIdParam,
  validators.paginationQuery,
  validate,
  VoteController.getContestVotes
);

// ─── Bulk operations (must be before /:id wildcard) ──────────────────────────

/**
 * @route   POST /api/votes/bulk-delete
 * @desc    Bulk delete votes by filter { contestId, contestantId, status, ids }
 * @access  Company Admin / Super Admin
 */
router.post(
  '/bulk-delete',
  VoteController.bulkDeleteVotes
);

// ─── Single vote routes (wildcards — must be LAST) ───────────────────────────

/**
 * @route   GET /api/votes/:id
 * @desc    Get vote details
 * @access  Company Admin / Super Admin
 * NOTE: Moved to protected section to prevent wildcard swallowing named routes above
 */
router.get(
  '/:id',
  validators.uuidParam,
  validate,
  VoteController.getVoteById
);

/**
 * @route   DELETE /api/votes/:id
 * @desc    Delete a single vote
 * @access  Company Admin / Super Admin
 */
router.delete(
  '/:id',
  validators.uuidParam,
  validate,
  VoteController.deleteVote
);

module.exports = router;