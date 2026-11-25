const ContestService = require('../services/contest.service');
const ApiResponse = require('../utils/response.util');
const prisma = require('../config/database');

/**
 * Contest Controller
 */
class ContestController {
  /**
   * Create new contest
   * POST /api/contests
   */
  static async createContest(req, res, next) {
    try {
      const bannerFile = req.file ? req.file.path : null;
      const contest = await ContestService.createContest(
        req.user.id,
        req.body,
        bannerFile
      );

      return ApiResponse.success(res, 201, 'Contest created successfully', contest);
    } catch (error) {
      next(error);
    }
  }


  /**
 * Get all active public contests
 * GET /api/contests/public
 */
static async getPublicContests(req, res, next) {
  try {
    const contests = await ContestService.getPublicContests();

    return ApiResponse.success(
      res,
      200,
      'Public contests retrieved successfully',
      contests
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * Get public platform statistics for landing page
   * GET /api/contests/public-stats
   */
  static async getPublicStats(req, res, next) {
    try {
      const [organizations, votesAgg] = await Promise.all([
        prisma.host.count({ where: { isActive: true } }),
        prisma.vote.aggregate({
          where: { status: 'COMPLETED' },
          _sum: { voteCount: true },
        }),
      ]);

      return ApiResponse.success(res, 200, 'Public stats retrieved successfully', {
        organizations,
        votesCast: votesAgg._sum.voteCount || 0,
        uptime: 99.9,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user's contests
   * GET /api/contests
   */
  static async getUserContests(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        status: req.query.status,
        hostId: req.query.hostId,
        search: req.query.search,
      };

      const result = await ContestService.getUserContests(req.user.id, filters);

      return ApiResponse.paginated(
        res,
        200,
        'Contests retrieved successfully',
        result.contests,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get contest by ID
   * GET /api/contests/:id
   */
  static async getContestById(req, res, next) {
    try {
      const contest = await ContestService.getContestById(
        req.params.id,
        req.user.id
      );

      return ApiResponse.success(res, 200, 'Contest retrieved successfully', contest);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get public contest details (for voting)
   * GET /api/contests/:id/public
   */
  static async getPublicContest(req, res, next) {
    try {
      const contest = await ContestService.getPublicContest(req.params.id);

      return ApiResponse.success(res, 200, 'Contest retrieved successfully', contest);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update contest
   * PUT /api/contests/:id
   */
  static async updateContest(req, res, next) {
    try {
      const bannerFile = req.file ? req.file.path : null;
      const updatedContest = await ContestService.updateContest(
        req.params.id,
        req.user.id,
        req.body,
        bannerFile
      );

      return ApiResponse.success(
        res,
        200,
        'Contest updated successfully',
        updatedContest
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete contest
   * DELETE /api/contests/:id
   */
  static async deleteContest(req, res, next) {
    try {
      const result = await ContestService.deleteContest(req.params.id, req.user.id);

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Pause/Resume contest
   * PATCH /api/contests/:id/toggle-pause
   */
  static async togglePause(req, res, next) {
    try {
      const updatedContest = await ContestService.togglePauseContest(
        req.params.id,
        req.user.id
      );

      return ApiResponse.success(
        res,
        200,
        'Contest pause status updated successfully',
        updatedContest
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle show/hide results
   * PATCH /api/contests/:id/toggle-results
   */
  static async toggleResults(req, res, next) {
    try {
      const updatedContest = await ContestService.toggleShowResults(
        req.params.id,
        req.user.id
      );

      return ApiResponse.success(
        res,
        200,
        'Contest results visibility updated successfully',
        updatedContest
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get contest statistics
   * GET /api/contests/:id/stats
   */
  static async getContestStats(req, res, next) {
    try {
      const stats = await ContestService.getContestStats(req.params.id, req.user.id);

      return ApiResponse.success(
        res,
        200,
        'Contest statistics retrieved successfully',
        stats
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all contests (Super Admin)
   * GET /api/contests/admin/all
   */
  static async getAllContests(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        status: req.query.status,
        search: req.query.search,
      };

      const result = await ContestService.getAllContests(filters);

      return ApiResponse.paginated(
        res,
        200,
        'All contests retrieved successfully',
        result.contests,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }


  static async getContestResults(req, res) {
  try {
    const contest = await ContestService.getContestResults(
      req.params.id,
      req.user.id,
      req.user.role
    );
    return res.json({ success: true, data: contest });
  } catch (error) {
    return res.status(error.message.includes('not found') ? 404 : 500)
      .json({ success: false, message: error.message });
  }
}
 
}

module.exports = ContestController;