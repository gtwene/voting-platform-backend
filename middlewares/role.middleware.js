const ApiResponse = require('../utils/response.util');
const { ROLES } = require('../config/constants');
const prisma = require('../config/database');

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
  if (req.user.role !== ROLES.COMPANY_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
    return ApiResponse.forbidden(res, 'Company Admin access required');
  }
  next();
};

const checkHostOwnership = async (req, res, next) => {
  try {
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

    if (host.userId !== req.user.id) {
      return ApiResponse.forbidden(
        res,
        'Access denied. You can only manage your own hosts.'
      );
    }

    next();
  } catch (error) {
    console.error('Error checking host ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

const checkContestOwnership = async (req, res, next) => {
  try {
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

    if (contest.host.userId !== req.user.id) {
      return ApiResponse.forbidden(
        res,
        'Access denied. You can only manage contests from your own hosts.'
      );
    }

    next();
  } catch (error) {
    console.error('Error checking contest ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

const checkCategoryOwnership = async (req, res, next) => {
  try {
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

    if (category.contest.host.userId !== req.user.id) {
      return ApiResponse.forbidden(
        res,
        'Access denied. You can only manage categories from your own contests.'
      );
    }

    next();
  } catch (error) {
    console.error('Error checking category ownership:', error);
    return ApiResponse.error(res, 500, 'Server error while checking permissions');
  }
};

const checkContestantOwnership = async (req, res, next) => {
  try {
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

    if (contestant.category.contest.host.userId !== req.user.id) {
      return ApiResponse.forbidden(
        res,
        'Access denied. You can only manage contestants from your own contests.'
      );
    }

    next();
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
