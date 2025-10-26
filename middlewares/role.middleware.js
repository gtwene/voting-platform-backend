const ApiResponse = require('../utils/response.util');
const { ROLES } = require('../config/constants');
const prisma = require('../config/database');
const PermissionService = require('../services/permission.service'); // ✅ ADD THIS

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res, 'User not authenticated');
    }
    if (!allowedRoles.includes(req.user.role)) {
      return ApiResponse.forbidden(
        res,
        `Access denied. Required role: ${allowedRoles.join(' or ')}`
      );
    }
    next();
  };
};

const isSuperAdmin = (req, res, next) => {
  if (!req.user) {
    return ApiResponse.unauthorized(res, 'User not authenticated');
  }
  if (req.user.role !== ROLES.SUPER_ADMIN) {
    return ApiResponse.forbidden(res, 'Super Admin access required');
  }
  next();
};

const isCompanyAdmin = (req, res, next) => {
  if (!req.user) {
    return ApiResponse.unauthorized(res, 'User not authenticated');
  }
  if (req.user.role !== ROLES.COMPANY_ADMIN && 
      req.user.role !== ROLES.SUPER_ADMIN &&
      req.user.role !== ROLES.SUB_ADMIN) { // ✅ ADD SUB_ADMIN
    return ApiResponse.forbidden(res, 'Company Admin access required');
  }
  next();
};

// ✅ UPDATED: Check host ownership or permission
const checkHostOwnership = async (req, res, next) => {
  try {
    // Super Admin always has access
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const hostId = req.params.id || req.params.hostId || req.body.hostId;
    
    if (!hostId) {
      return ApiResponse.error(res, 400, 'Host ID is required');
    }

    const host = await prisma.host.findUnique({
      where: { id: hostId },
      select: { userId: true }
    });

    if (!host) {
      return ApiResponse.error(res, 404, 'Host not found');
    }

    // Check if user owns the host
    if (host.userId === req.user.id) {
      return next();
    }

    // ✅ NEW: Check if user has delegated permission
    const hasPermission = await PermissionService.hasPermission(
      req.user.id,
      'HOST',
      hostId,
      'view' // Basic check - controllers will validate specific actions
    );

    if (hasPermission) {
      return next();
    }

    return ApiResponse.forbidden(
      res,
      'Access denied. You can only manage your own hosts.'
    );
  } catch (error) {
    console.error('Error checking host ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

// ✅ UPDATED: Check contest ownership or permission
const checkContestOwnership = async (req, res, next) => {
  try {
    // Super Admin always has access
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const contestId = req.params.id || req.params.contestId;
    
    if (!contestId) {
      return ApiResponse.error(res, 400, 'Contest ID is required');
    }

    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: {
        host: { select: { userId: true } }
      }
    });

    if (!contest) {
      return ApiResponse.error(res, 404, 'Contest not found');
    }

    // Check if user owns the contest (via host)
    if (contest.host.userId === req.user.id) {
      return next();
    }

    // ✅ NEW: Check if user has delegated permission
    const hasPermission = await PermissionService.hasPermission(
      req.user.id,
      'CONTEST',
      contestId,
      'view'
    );

    if (hasPermission) {
      return next();
    }

    return ApiResponse.forbidden(
      res,
      'Access denied. You can only manage contests from your own hosts.'
    );
  } catch (error) {
    console.error('Error checking contest ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

// ✅ UPDATED: Check category ownership or permission
const checkCategoryOwnership = async (req, res, next) => {
  try {
    // Super Admin always has access
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const categoryId = req.params.id || req.params.categoryId || req.body.categoryId;
    
    if (!categoryId) {
      return ApiResponse.error(res, 400, 'Category ID is required');
    }

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        contest: {
          include: {
            host: { select: { userId: true } }
          }
        }
      }
    });

    if (!category) {
      return ApiResponse.error(res, 404, 'Category not found');
    }

    // Check if user owns the category (via contest -> host)
    if (category.contest.host.userId === req.user.id) {
      return next();
    }

    // ✅ NEW: Check if user has delegated permission
    const hasPermission = await PermissionService.hasPermission(
      req.user.id,
      'CATEGORY',
      categoryId,
      'view'
    );

    // Also check contest-level permission
    const hasContestPermission = await PermissionService.hasPermission(
      req.user.id,
      'CONTEST',
      category.contest.id,
      'view'
    );

    if (hasPermission || hasContestPermission) {
      return next();
    }

    return ApiResponse.forbidden(
      res,
      'Access denied. You can only manage categories from your own contests.'
    );
  } catch (error) {
    console.error('Error checking category ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

// ✅ UPDATED: Check contestant ownership or permission
const checkContestantOwnership = async (req, res, next) => {
  try {
    // Super Admin always has access
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const contestantId = req.params.id || req.params.contestantId;
    
    if (!contestantId) {
      return ApiResponse.error(res, 400, 'Contestant ID is required');
    }

    const contestant = await prisma.contestant.findUnique({
      where: { id: contestantId },
      include: {
        category: {
          include: {
            contest: {
              include: {
                host: { select: { userId: true } }
              }
            }
          }
        }
      }
    });

    if (!contestant) {
      return ApiResponse.error(res, 404, 'Contestant not found');
    }

    // Check if user owns the contestant (via category -> contest -> host)
    if (contestant.category.contest.host.userId === req.user.id) {
      return next();
    }

    // ✅ NEW: Check if user has delegated permission
    const hasPermission = await PermissionService.hasPermission(
      req.user.id,
      'CONTESTANT',
      contestantId,
      'view'
    );

    // Also check category-level permission
    const hasCategoryPermission = await PermissionService.hasPermission(
      req.user.id,
      'CATEGORY',
      contestant.category.id,
      'view'
    );

    // Also check contest-level permission
    const hasContestPermission = await PermissionService.hasPermission(
      req.user.id,
      'CONTEST',
      contestant.category.contest.id,
      'view'
    );

    if (hasPermission || hasCategoryPermission || hasContestPermission) {
      return next();
    }

    return ApiResponse.forbidden(
      res,
      'Access denied. You can only manage contestants from your own contests.'
    );
  } catch (error) {
    console.error('Error checking contestant ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

module.exports = {
  authorize,
  isSuperAdmin,
  isCompanyAdmin,
  checkHostOwnership,
  checkContestOwnership,
  checkCategoryOwnership,
  checkContestantOwnership,
};