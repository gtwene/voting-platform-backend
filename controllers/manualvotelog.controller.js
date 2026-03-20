const ManualVoteLogService = require('../services/manualvotelog.service');
const ApiResponse = require('../utils/response.util');

class ManualVoteLogController {

  /**
   * Add manual vote
   * POST /api/votes/manual
   */
  static async addManualVote(req, res, next) {
    try {
      const result = await ManualVoteLogService.addManualVote(
        req.user.id,
        req.user.role,
        req.body
      );
      return ApiResponse.success(res, 201, 'Manual vote added successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reverse a manual vote
   * POST /api/votes/manual-logs/:logId/reverse
   */
  static async reverseManualVote(req, res, next) {
    try {
      const result = await ManualVoteLogService.reverseManualVote(
        req.params.logId,
        req.user.id,
        req.user.role,
        req.body.reversalNote || null
      );
      return ApiResponse.success(res, 200, result.message, result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get manual vote logs for a contest
   * GET /api/votes/manual-logs/contest/:contestId
   */
  static async getManualVoteLogs(req, res, next) {
    try {
      const filters = {
        contestantId: req.query.contestantId,
        isReversed:   req.query.isReversed,
        page:         req.query.page,
        pageSize:     req.query.pageSize,
      };
      const result = await ManualVoteLogService.getManualVoteLogs(
        req.params.contestId,
        req.user.id,
        req.user.role,
        filters
      );
      return ApiResponse.success(res, 200, 'Manual vote logs retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get ALL manual vote logs (Super Admin only)
   * GET /api/votes/manual-logs
   */
  static async getAllManualVoteLogs(req, res, next) {
    try {
      const filters = {
        contestId:  req.query.contestId,
        isReversed: req.query.isReversed,
        page:       req.query.page,
        pageSize:   req.query.pageSize,
      };
      const result = await ManualVoteLogService.getAllManualVoteLogs(filters);
      return ApiResponse.success(res, 200, 'All manual vote logs retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ManualVoteLogController;