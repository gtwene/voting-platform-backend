const UserService = require('../services/user.service');
const ApiResponse = require('../utils/response.util');

/**
 * User Controller
 */
class UserController {
  /**
   * Get all users (Super Admin only)
   * GET /api/users
   */
  static async getAllUsers(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        role: req.query.role,
        approvalStatus: req.query.approvalStatus,
        search: req.query.search,
      };

      const result = await UserService.getAllUsers(filters);

      return ApiResponse.paginated(
        res,
        200,
        'Users retrieved successfully',
        result.users,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user by ID
   * GET /api/users/:id
   */
  static async getUserById(req, res, next) {
    try {
      const user = await UserService.getUserById(req.params.id);

      return ApiResponse.success(res, 200, 'User retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Approve user
   * PUT /api/users/:id/approve
   */
  static async approveUser(req, res, next) {
    try {
      const updatedUser = await UserService.approveUser(
        req.params.id,
        req.user.id
      );

      return ApiResponse.success(res, 200, 'User approved successfully', updatedUser);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reject user
   * PUT /api/users/:id/reject
   */
  static async rejectUser(req, res, next) {
    try {
      const { reason } = req.body;

      if (!reason || reason.trim() === '') {
        return ApiResponse.error(res, 400, 'Rejection reason is required');
      }

      const updatedUser = await UserService.rejectUser(req.params.id, reason);

      return ApiResponse.success(res, 200, 'User rejected successfully', updatedUser);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete user
   * DELETE /api/users/:id
   */
  static async deleteUser(req, res, next) {
    try {
      const result = await UserService.deleteUser(req.params.id);

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get pending approvals count
   * GET /api/users/pending/count
   */
  static async getPendingCount(req, res, next) {
    try {
      const count = await UserService.getPendingApprovalsCount();

      return ApiResponse.success(res, 200, 'Pending approvals count retrieved', {
        count,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = UserController;