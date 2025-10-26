const prisma = require('../config/database');
const { RESOURCE_TYPES, ROLES } = require('../config/constants');

/**
 * Permission Service
 * Handles all permission operations for Sub-Admins and delegated users
 */
class PermissionService {
  /**
   * Grant permission to a user
   * @param {String} grantedBy - ID of user granting permission (Super Admin or Company Admin)
   * @param {Object} permissionData - Permission details
   * @returns {Object} - Created permission
   */
  static async grantPermission(grantedBy, permissionData) {
    const {
      userId,
      resourceType,
      resourceId = null,
      canView = true,
      canCreate = false,
      canEdit = false,
      canDelete = false,
      canManageAll = false,
    } = permissionData;

    // Validate resource type
    if (!Object.values(RESOURCE_TYPES).includes(resourceType)) {
      throw new Error('Invalid resource type');
    }

    // Verify the user receiving permission exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // If resourceId is provided, verify the resource exists
    if (resourceId) {
      await this._validateResource(resourceType, resourceId);
    }

    // Check if permission already exists
    const existingPermission = await prisma.permission.findFirst({
      where: {
        userId,
        resourceType,
        resourceId,
      },
    });

    if (existingPermission) {
      throw new Error('Permission already exists for this user and resource');
    }

    // Create permission
    const permission = await prisma.permission.create({
      data: {
        userId,
        resourceType,
        resourceId,
        canView,
        canCreate,
        canEdit,
        canDelete,
        canManageAll,
        grantedBy,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        grantor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return permission;
  }

  /**
   * Revoke permission
   * @param {String} permissionId - Permission ID to revoke
   * @param {String} revokedBy - ID of user revoking permission
   * @returns {Object} - Success message
   */
  static async revokePermission(permissionId, revokedBy) {
    const permission = await prisma.permission.findUnique({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new Error('Permission not found');
    }

    // Only the grantor or Super Admin can revoke
    const revoker = await prisma.user.findUnique({
      where: { id: revokedBy },
    });

    if (revoker.role !== ROLES.SUPER_ADMIN && permission.grantedBy !== revokedBy) {
      throw new Error('You can only revoke permissions you granted');
    }

    await prisma.permission.delete({
      where: { id: permissionId },
    });

    return { message: 'Permission revoked successfully' };
  }

  /**
   * Update permission
   * @param {String} permissionId - Permission ID to update
   * @param {Object} updateData - Updated permission data
   * @param {String} updatedBy - ID of user updating permission
   * @returns {Object} - Updated permission
   */
  static async updatePermission(permissionId, updateData, updatedBy) {
    const permission = await prisma.permission.findUnique({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new Error('Permission not found');
    }

    // Only the grantor or Super Admin can update
    const updater = await prisma.user.findUnique({
      where: { id: updatedBy },
    });

    if (updater.role !== ROLES.SUPER_ADMIN && permission.grantedBy !== updatedBy) {
      throw new Error('You can only update permissions you granted');
    }

    const updatedPermission = await prisma.permission.update({
      where: { id: permissionId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    return updatedPermission;
  }

  /**
   * Get all permissions for a user
   * @param {String} userId - User ID
   * @returns {Array} - User's permissions
   */
  static async getUserPermissions(userId) {
    const permissions = await prisma.permission.findMany({
      where: { userId },
      include: {
        grantor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return permissions;
  }

  /**
   * Get all permissions granted by a user
   * @param {String} grantedBy - Grantor ID
   * @returns {Array} - Permissions granted by this user
   */
  static async getGrantedPermissions(grantedBy) {
    const permissions = await prisma.permission.findMany({
      where: { grantedBy },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return permissions;
  }

  /**
   * Check if user has permission for a specific resource and action
   * @param {String} userId - User ID
   * @param {String} resourceType - Resource type (HOST, CONTEST, etc.)
   * @param {String} resourceId - Resource ID
   * @param {String} action - Action to check (view, create, edit, delete, manageAll)
   * @returns {Boolean} - Has permission or not
   */
  static async hasPermission(userId, resourceType, resourceId, action) {
    // Get user role
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    // Super Admin always has permission
    if (user.role === ROLES.SUPER_ADMIN) {
      return true;
    }

    // Check if user owns the resource (Company Admin owning their own resources)
    const ownsResource = await this._checkResourceOwnership(userId, resourceType, resourceId);
    if (ownsResource) {
      return true;
    }

    // Check delegated permissions
    const permissions = await prisma.permission.findMany({
      where: {
        userId,
        resourceType: {
          in: [resourceType, RESOURCE_TYPES.ALL],
        },
        OR: [
          { resourceId: resourceId },
          { resourceId: null }, // General permission for all resources of this type
        ],
      },
    });

    if (permissions.length === 0) {
      return false;
    }

    // Check if any permission grants the requested action
    for (const permission of permissions) {
      if (permission.canManageAll) {
        return true;
      }

      const actionMap = {
        view: permission.canView,
        create: permission.canCreate,
        edit: permission.canEdit,
        delete: permission.canDelete,
      };

      if (actionMap[action]) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get all resources a user has access to
   * @param {String} userId - User ID
   * @param {String} resourceType - Resource type (HOST, CONTEST, etc.)
   * @returns {Array} - Resource IDs user can access
   */
  static async getAccessibleResources(userId, resourceType) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    // Super Admin has access to everything
    if (user.role === ROLES.SUPER_ADMIN) {
      return { all: true, resourceIds: [] };
    }

    // Get permissions
    const permissions = await prisma.permission.findMany({
      where: {
        userId,
        resourceType: {
          in: [resourceType, RESOURCE_TYPES.ALL],
        },
      },
      select: {
        resourceId: true,
      },
    });

    // If any permission has resourceId = null, user has access to all
    const hasGeneralAccess = permissions.some((p) => p.resourceId === null);
    if (hasGeneralAccess) {
      return { all: true, resourceIds: [] };
    }

    // Return specific resource IDs
    const resourceIds = permissions
      .map((p) => p.resourceId)
      .filter((id) => id !== null);

    return { all: false, resourceIds };
  }

  /**
   * Private: Validate if resource exists
   */
  static async _validateResource(resourceType, resourceId) {
    let exists = false;

    switch (resourceType) {
      case RESOURCE_TYPES.HOST:
        exists = await prisma.host.findUnique({ where: { id: resourceId } });
        break;
      case RESOURCE_TYPES.CONTEST:
        exists = await prisma.contest.findUnique({ where: { id: resourceId } });
        break;
      case RESOURCE_TYPES.CATEGORY:
        exists = await prisma.category.findUnique({ where: { id: resourceId } });
        break;
      case RESOURCE_TYPES.CONTESTANT:
        exists = await prisma.contestant.findUnique({ where: { id: resourceId } });
        break;
    }

    if (!exists) {
      throw new Error(`${resourceType} not found`);
    }

    return true;
  }

  /**
   * Private: Check if user owns the resource
   */
  static async _checkResourceOwnership(userId, resourceType, resourceId) {
    let resource = null;

    switch (resourceType) {
      case RESOURCE_TYPES.HOST:
        resource = await prisma.host.findFirst({
          where: { id: resourceId, userId },
        });
        break;
      case RESOURCE_TYPES.CONTEST:
        resource = await prisma.contest.findFirst({
          where: { id: resourceId, userId },
        });
        break;
      case RESOURCE_TYPES.CATEGORY:
        resource = await prisma.category.findFirst({
          where: { id: resourceId, userId },
        });
        break;
      case RESOURCE_TYPES.CONTESTANT:
        resource = await prisma.contestant.findFirst({
          where: { id: resourceId, userId },
        });
        break;
    }

    return resource !== null;
  }
}

module.exports = PermissionService;