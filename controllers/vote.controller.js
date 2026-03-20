const VoteService = require('../services/vote.service');
const ApiResponse = require('../utils/response.util');

/**
 * Vote Controller
 */
class VoteController {
  /**
   * Cast vote (public)
   * POST /api/votes/cast
   */
  static async castVote(req, res, next) {
    try {
      const userId = req.user ? req.user.id : null;
      const ipAddress = req.ip || req.connection.remoteAddress;

      const vote = await VoteService.castVote(req.body, userId, ipAddress);

      return ApiResponse.success(res, 201, 'Vote cast successfully', vote);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add manual vote (Company Admin)
   * POST /api/votes/manual
   */
  static async addManualVote(req, res, next) {
    try {
      const vote = await VoteService.addManualVote(req.user.id, req.body);

      return ApiResponse.success(res, 201, 'Manual vote added successfully', vote);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get votes for a contest
   * GET /api/votes/contest/:contestId
   */
  // static async getContestVotes(req, res, next) {
  //   try {
  //     const filters = {
  //       page: req.query.page,
  //       pageSize: req.query.pageSize,
  //       categoryId: req.query.categoryId,
  //       contestantId: req.query.contestantId,
  //       status: req.query.status,
  //     };

  //     const result = await VoteService.getContestVotes(
  //       req.params.contestId,
  //       req.user.id,
  //       filters
  //     );

  //     return ApiResponse.paginated(
  //       res,
  //       200,
  //       'Votes retrieved successfully',
  //       result.votes,
  //       result.pagination
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  static async getContestVotes(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        categoryId: req.query.categoryId,
        contestantId: req.query.contestantId,
        status: req.query.status,
      };

      const result = await VoteService.getContestVotes(
        req.params.contestId,
        req.user.id,
        req.user.role, // ✅ Pass user role
        filters
      );

      return ApiResponse.paginated(
        res,
        200,
        'Votes retrieved successfully',
        result.votes,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get vote details
   * GET /api/votes/:id
   */
  static async getVoteById(req, res, next) {
    try {
      const vote = await VoteService.getVoteById(req.params.id);

      return ApiResponse.success(res, 200, 'Vote retrieved successfully', vote);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get voting statistics
   * GET /api/votes/contest/:contestId/stats
   */
  // static async getVotingStats(req, res, next) {
  //   try {
  //     const stats = await VoteService.getVotingStats(req.params.contestId, req.user.id);

  //     return ApiResponse.success(
  //       res,
  //       200,
  //       'Voting statistics retrieved successfully',
  //       stats
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  static async getVotingStats(req, res, next) {
    try {
      const stats = await VoteService.getVotingStats(
        req.params.contestId,
        req.user.id,
        req.user.role // ✅ Pass user role
      );

      return ApiResponse.success(
        res,
        200,
        'Voting statistics retrieved successfully',
        stats
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily votes
   * GET /api/votes/contest/:contestId/daily
   */
  // static async getDailyVotes(req, res, next) {
  // try {
  //   const days = parseInt(req.query.days) || 7;
  //   const dailyVotes = await VoteService.getDailyVotes(
  //     req.params.contestId,
  //     req.user.id,
  //     days
  //   );

  //   // Convert BigInt values in the result to numbers or strings
  //   const serialized = dailyVotes.map((item) => ({
  //     ...item,
  //     votes: Number(item.votes),          // Convert BigInt → Number
  //     transactions: Number(item.transactions), // Convert BigInt → Number
  //   }));

  //   return ApiResponse.success(
  //     res,
  //     200,
  //     'Daily votes retrieved successfully',
  //     serialized
  //   );
  // } catch (error) {
  //   next(error);
  // }

   static async getDailyVotes(req, res, next) {
    try {
      const days = parseInt(req.query.days) || 7;
      const dailyVotes = await VoteService.getDailyVotes(
        req.params.contestId,
        req.user.id,
        req.user.role, // ✅ Pass user role
        days
      );

      const serialized = dailyVotes.map((item) => ({
        ...item,
        votes: Number(item.votes),
        transactions: Number(item.transactions),
      }));

      return ApiResponse.success(
        res,
        200,
        'Daily votes retrieved successfully',
        serialized
      );
    } catch (error) {
      next(error);
    }
  }


  // static async getDailyVotes(req, res, next) {
  //   try {
  //     const days = parseInt(req.query.days) || 7;
  //     const dailyVotes = await VoteService.getDailyVotes(
  //       req.params.contestId,
  //       req.user.id,
  //       days
  //     );

  //     return ApiResponse.success(
  //       res,
  //       200,
  //       'Daily votes retrieved successfully',
  //       dailyVotes
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }


  /**
 * Delete a single vote
 * DELETE /api/votes/:id
 */
static async deleteVote(req, res, next) {
  try {
    const result = await VoteService.deleteVote(
      req.params.id,
      req.user.id,
      req.user.role
    );
    return ApiResponse.success(res, 200, result.message, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Bulk delete votes
 * POST /api/votes/bulk-delete
 * Body: { contestId?, contestantId?, status?, ids?: [] }
 */
static async bulkDeleteVotes(req, res, next) {
  try {
    const result = await VoteService.bulkDeleteVotes(
      req.body,
      req.user.id,
      req.user.role
    );
    return ApiResponse.success(res, 200, result.message, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Recalculate vote counts for a contest
 * POST /api/votes/contest/:contestId/recalculate
 */
static async recalculateVoteCounts(req, res, next) {
  try {
    const result = await VoteService.recalculateVoteCounts(
      req.params.contestId,
      req.user.id,
      req.user.role
    );
    return ApiResponse.success(res, 200, result.message, result);
  } catch (error) {
    next(error);
  }
}


}

module.exports = VoteController;