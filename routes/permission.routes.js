const express = require('express');
const router = express.Router();
const PermissionController = require('../controllers/permission.controller');
const { protect } = require('../middlewares/auth.middlewares');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');

/**
 * All routes require authentication
 */
router.use(protect);

/**
 * @route   POST /api/permissions/grant
 * @desc    Grant permission to a user
 * @access  Super Admin, Company Admin
 */
router.post(
  '/grant',
  authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  validators.grantPermission,
  validate,
  PermissionController.grantPermission
);

/**
 * @route   PUT /api/permissions/:id
 * @desc    Update permission
 * @access  Super Admin, Company Admin (own granted permissions)
 */
router.put(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  validators.uuidParam,
  validate,
  PermissionController.updatePermission
);

/**
 * @route   DELETE /api/permissions/:id
 * @desc    Revoke permission
 * @access  Super Admin, Company Admin (own granted permissions)
 */
router.delete(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  validators.uuidParam,
  validate,
  PermissionController.revokePermission
);

/**
 * @route   GET /api/permissions/me
 * @desc    Get my permissions (current user)
 * @access  Authenticated users
 */
router.get('/me', PermissionController.getMyPermissions);

/**
 * @route   GET /api/permissions/granted
 * @desc    Get all permissions granted by current user
 * @access  Super Admin, Company Admin
 */
router.get(
  '/granted',
  authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  PermissionController.getGrantedPermissions
);

/**
 * @route   GET /api/permissions/user/:userId
 * @desc    Get all permissions for a specific user
 * @access  Super Admin, Company Admin
 */
router.get(
  '/user/:userId',
  authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  validators.uuidParam,
  validate,
  PermissionController.getUserPermissions
);

module.exports = router;