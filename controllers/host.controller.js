const HostService = require('../services/host.service');
const ApiResponse = require('../utils/response.util');

class HostController {
  static async createHost(req, res, next) {
    try {
      const logoFile = req.file ? req.file.path : null;
      const host = await HostService.createHost(req.user.id, req.body, logoFile);
      return ApiResponse.success(res, 201, 'Host created successfully', host);
    } catch (error) {
      next(error);
    }
  }

  static async getUserHosts(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        isActive: req.query.isActive,
      };
      const result = await HostService.getUserHosts(req.user.id, filters);
      return ApiResponse.paginated(
        res,
        200,
        'Hosts retrieved successfully',
        result.hosts,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  // MODIFY: Pass userRole
  static async getHostById(req, res, next) {
    try {
      const host = await HostService.getHostById(
        req.params.id, 
        req.user.id,
        req.user.role // ADD THIS
      );
      return ApiResponse.success(res, 200, 'Host retrieved successfully', host);
    } catch (error) {
      next(error);
    }
  }

  // MODIFY: Pass userRole
  static async updateHost(req, res, next) {
    try {
      const logoFile = req.file ? req.file.path : null;
      const updatedHost = await HostService.updateHost(
        req.params.id,
        req.user.id,
        req.body,
        logoFile,
        req.user.role // ADD THIS
      );
      return ApiResponse.success(res, 200, 'Host updated successfully', updatedHost);
    } catch (error) {
      next(error);
    }
  }

  // MODIFY: Pass userRole
  static async deleteHost(req, res, next) {
    try {
      const result = await HostService.deleteHost(
        req.params.id, 
        req.user.id,
        req.user.role // ADD THIS
      );
      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  // MODIFY: Pass userRole
  static async toggleStatus(req, res, next) {
    try {
      const updatedHost = await HostService.toggleHostStatus(
        req.params.id,
        req.user.id,
        req.user.role // ADD THIS
      );
      return ApiResponse.success(res, 200, 'Host status updated successfully', updatedHost);
    } catch (error) {
      next(error);
    }
  }

  static async getAllHosts(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        isActive: req.query.isActive,
        search: req.query.search,
      };
      const result = await HostService.getAllHosts(filters);
      return ApiResponse.paginated(
        res,
        200,
        'All hosts retrieved successfully',
        result.hosts,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * ✅ NEW: Transfer host ownership (Super Admin only)
   * POST /api/hosts/:id/transfer
   */
  static async transferOwnership(req, res, next) {
    try {
      const { newOwnerId } = req.body;

      if (!newOwnerId) {
        return ApiResponse.error(res, 400, 'newOwnerId is required');
      }

      const result = await HostService.transferHostOwnership(
        req.params.id,
        newOwnerId,
        req.user.id
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = HostController;
