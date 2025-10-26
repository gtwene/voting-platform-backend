const ContestantService = require('../services/contestant.service');
const ApiResponse = require('../utils/response.util');

/**
 * Contestant Controller
 */
class ContestantController {
  /**
   * Create new contestant
   * POST /api/contestants
   */
  static async createContestant(req, res, next) {
    try {
      const photoFile = req.file ? req.file.path : null;
      const contestant = await ContestantService.createContestant(
        req.user.id,
        req.body,
        photoFile,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        201,
        'Contestant created successfully',
        contestant
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get contestants for a category
   * GET /api/contestants/category/:categoryId
   */
  static async getCategoryContestants(req, res, next) {
    try {
      const contestants = await ContestantService.getCategoryContestants(
        req.params.categoryId,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Contestants retrieved successfully',
        contestants
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get contestant by ID
   * GET /api/contestants/:id
   */
  static async getContestantById(req, res, next) {
    try {
      const contestant = await ContestantService.getContestantById(
        req.params.id,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Contestant retrieved successfully',
        contestant
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update contestant
   * PUT /api/contestants/:id
   */
  static async updateContestant(req, res, next) {
    try {
      const photoFile = req.file ? req.file.path : null;
      const updatedContestant = await ContestantService.updateContestant(
        req.params.id,
        req.user.id,
        req.body,
        photoFile,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Contestant updated successfully',
        updatedContestant
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete contestant
   * DELETE /api/contestants/:id
   */
  static async deleteContestant(req, res, next) {
    try {
      const result = await ContestantService.deleteContestant(
        req.params.id,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reorder contestants
   * PUT /api/contestants/reorder
   */
  static async reorderContestants(req, res, next) {
    try {
      const { orderedIds } = req.body;

      if (!orderedIds || !Array.isArray(orderedIds)) {
        return ApiResponse.error(res, 400, 'orderedIds array is required');
      }

      const result = await ContestantService.reorderContestants(
        req.user.id,
        orderedIds,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get contestant statistics
   * GET /api/contestants/:id/stats
   */
  static async getContestantStats(req, res, next) {
    try {
      const stats = await ContestantService.getContestantStats(
        req.params.id,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Contestant statistics retrieved successfully',
        stats
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ContestantController;