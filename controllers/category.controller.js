const CategoryService = require('../services/category.service');
const ApiResponse = require('../utils/response.util');

/**
 * Category Controller
 */
class CategoryController {
  /**
   * Create new category
   * POST /api/categories
   */
  static async createCategory(req, res, next) {
    try {
      const category = await CategoryService.createCategory(
        req.user.id,
        req.body,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(res, 201, 'Category created successfully', category);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get categories for a contest
   * GET /api/categories/contest/:contestId
   */
  static async getContestCategories(req, res, next) {
    try {
      const categories = await CategoryService.getContestCategories(
        req.params.contestId,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Categories retrieved successfully',
        categories
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get category by ID
   * GET /api/categories/:id
   */
  static async getCategoryById(req, res, next) {
    try {
      const category = await CategoryService.getCategoryById(
        req.params.id,
        req.user.id,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(res, 200, 'Category retrieved successfully', category);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update category
   * PUT /api/categories/:id
   */
  static async updateCategory(req, res, next) {
    try {
      const updatedCategory = await CategoryService.updateCategory(
        req.params.id,
        req.user.id,
        req.body,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(
        res,
        200,
        'Category updated successfully',
        updatedCategory
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete category
   * DELETE /api/categories/:id
   */
  static async deleteCategory(req, res, next) {
    try {
      const result = await CategoryService.deleteCategory(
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
   * Reorder categories
   * PUT /api/categories/reorder
   */
  static async reorderCategories(req, res, next) {
    try {
      const { orderedIds } = req.body;

      if (!orderedIds || !Array.isArray(orderedIds)) {
        return ApiResponse.error(res, 400, 'orderedIds array is required');
      }

      const result = await CategoryService.reorderCategories(
        req.user.id,
        orderedIds,
        req.user.role // ✅ ADD THIS
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CategoryController;