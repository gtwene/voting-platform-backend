const express = require('express');
const router = express.Router();
const UserController = require('../controllers/user.controller');
const { protect } = require('../middlewares/auth.middlewares');
const { isSuperAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');

/**
 * All routes require authentication and Super Admin role
 */
router.use(protect);
router.use(isSuperAdmin);

/**
 * @route   GET /api/users/pending/count
 * @desc    Get pending approvals count
 * @access  Super Admin
 */
router.get('/pending/count', UserController.getPendingCount);

/**
 * @route   GET /api/users
 * @desc    Get all users with filters
 * @access  Super Admin
 */
router.get(
  '/',
  validators.paginationQuery,
  validate,
  UserController.getAllUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Super Admin
 */
router.get(
  '/:id',
  validators.uuidParam,
  validate,
  UserController.getUserById
);

/**
 * @route   PUT /api/users/:id/approve
 * @desc    Approve user registration
 * @access  Super Admin
 */
router.put(
  '/:id/approve',
  validators.uuidParam,
  validate,
  UserController.approveUser
);

/**
 * @route   PUT /api/users/:id/reject
 * @desc    Reject user registration
 * @access  Super Admin
 */
router.put(
  '/:id/reject',
  validators.uuidParam,
  validate,
  UserController.rejectUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Super Admin
 */
router.delete(
  '/:id',
  validators.uuidParam,
  validate,
  UserController.deleteUser
);

module.exports = router;