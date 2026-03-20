const express = require('express');
const router = express.Router();
const VoteController = require('../controllers/vote.controller');
const { protect, optionalAuth } = require('../middlewares/auth.middlewares');
const { isCompanyAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');

/**
 * Public Routes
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
 * @route   GET /api/votes/:id
 * @desc    Get vote details
 * @access  Public
 */
router.get(
  '/:id',
  validators.uuidParam,
  validate,
  VoteController.getVoteById
);

/**
 * Protected Routes - Require Authentication
 */
router.use(protect);
router.use(isCompanyAdmin);

/**
 * @route   POST /api/votes/manual
 * @desc    Add manual vote
 * @access  Company Admin
 */
router.post(
  '/manual',
  validators.castVote,
  validate,
  VoteController.addManualVote
);

/**
 * @route   GET /api/votes/contest/:contestId/stats
 * @desc    Get voting statistics
 * @access  Company Admin (own contests)
 */
router.get(
  '/contest/:contestId/stats',
  validators.contestIdParam,
  validate,
  VoteController.getVotingStats
);

/**
 * @route   GET /api/votes/contest/:contestId/daily
 * @desc    Get daily votes
 * @access  Company Admin (own contests)
 */
router.get(
  '/contest/:contestId/daily',
  validators.contestIdParam,
  validate,
  VoteController.getDailyVotes
);

/**
 * @route   GET /api/votes/contest/:contestId
 * @desc    Get votes for a contest
 * @access  Company Admin (own contests)
 */
router.get(
  '/contest/:contestId',
  validators.contestIdParam,
  // validators.uuidContestParam, 
  validators.paginationQuery,
  validate,
  VoteController.getContestVotes
);


/**
 * @route   POST /api/votes/contest/:contestId/recalculate
 * @desc    Recalculate all contestant vote counts (fix drift without deleting)
 * @access  Company Admin
 */
router.post(
  '/contest/:contestId/recalculate',
  validators.contestIdParam,
  validate,
  VoteController.recalculateVoteCounts
);

/**
 * @route   POST /api/votes/bulk-delete
 * @desc    Bulk delete votes by filter { contestId, contestantId, status, ids }
 * @access  Company Admin
 */
router.post(
  '/bulk-delete',
  VoteController.bulkDeleteVotes
);

/**
 * @route   DELETE /api/votes/:id
 * @desc    Delete a single vote
 * @access  Company Admin
 */
router.delete(
  '/:id',
  validators.uuidParam,
  validate,
  VoteController.deleteVote
);


module.exports = router;