const PermissionService = require('../services/permission.service');
const ApiResponse = require('../utils/response.util');

/**
 * Permission Controller
 * Handles permission management for Sub-Admins
 */
class PermissionController {
  /**
   * Grant permission to a user
   * POST /api/permissions/grant
   */
  static async grantPermission(req, res, next) {
    try {
      const permission = await PermissionService.grantPermission(
        req.user.id,
        req.body
      );

      return ApiResponse.success(
        res,
        201,
        'Permission granted successfully',
        permission
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Revoke permission
   * DELETE /api/permissions/:id
   */
  static async revokePermission(req, res, next) {
    try {
      const result = await PermissionService.revokePermission(
        req.params.id,
        req.user.id
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update permission
   * PUT /api/permissions/:id
   */
  static async updatePermission(req, res, next) {
    try {
      const updatedPermission = await PermissionService.updatePermission(
        req.params.id,
        req.body,
        req.user.id
      );

      return ApiResponse.success(
        res,
        200,
        'Permission updated successfully',
        updatedPermission
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all permissions for a user
   * GET /api/permissions/user/:userId
   */
  static async getUserPermissions(req, res, next) {
    try {
      const permissions = await PermissionService.getUserPermissions(
        req.params.userId
      );

      return ApiResponse.success(
        res,
        200,
        'User permissions retrieved successfully',
        permissions
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all permissions granted by current user
   * GET /api/permissions/granted
   */
  static async getGrantedPermissions(req, res, next) {
    try {
      const permissions = await PermissionService.getGrantedPermissions(
        req.user.id
      );

      return ApiResponse.success(
        res,
        200,
        'Granted permissions retrieved successfully',
        permissions
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get my permissions (current user)
   * GET /api/permissions/me
   */
  static async getMyPermissions(req, res, next) {
    try {
      const permissions = await PermissionService.getUserPermissions(
        req.user.id
      );

      return ApiResponse.success(
        res,
        200,
        'Your permissions retrieved successfully',
        permissions
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = PermissionController;