// ============================================
// middleware/rbac.middleware.js
// Role-Based Access Control Middleware
// ============================================

const checkRole = (allowedRoles) => {
  // Handle both array and spread syntax
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Debug logging (remove in production)
    console.log('RBAC Check:', {
      userRole: req.user.role,
      allowedRoles: roles,
      isAllowed: roles.includes(req.user.role)
    });

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
        details: `Required: ${roles.join(' or ')}, You have: ${req.user.role}`
      });
    }

    next();
  };
};

module.exports = { checkRole };