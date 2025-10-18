const JWTUtil = require('../utils/jwt.util');
const ApiResponse = require('../utils/response.util');
const prisma = require('../config/database');

/**
 * Protect routes - Verify JWT token
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Get token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return ApiResponse.unauthorized(res, 'Not authorized, no token provided');
    }

    // Verify token
    const decoded = JWTUtil.verifyToken(token);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isVerified: true,
        isApproved: true,
        approvalStatus: true,
      },
    });

    // Check if user exists
    if (!user) {
      return ApiResponse.unauthorized(res, 'User not found');
    }

    // Check if user is approved (except for SUPER_ADMIN)
    if (user.role !== 'SUPER_ADMIN' && !user.isApproved) {
      return ApiResponse.forbidden(res, 'Your account is pending approval');
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    return ApiResponse.unauthorized(res, 'Not authorized, token failed');
  }
};

/**
 * Optional Auth - Attach user if token exists, but don't block
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = JWTUtil.verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      });

      if (user) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    // Continue without user
    next();
  }
};

module.exports = {
  protect,
  optionalAuth,
};