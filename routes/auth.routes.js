const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/auth.controller');
// const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const { protect } = require('../middlewares/auth.middlewares');

/**
 * @route   POST /api/auth/register
 * @desc    Register new user with first host
 * @access  Public
 */
router.post(
  '/register',
  validators.register,
  validate,
  AuthController.register
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  validators.login,
  validate,
  AuthController.login
);

/**
 * @route   GET /api/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get(
  '/profile',
  protect,
  AuthController.getProfile
);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put(
  '/profile',
  protect,
  AuthController.updateProfile
);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.put(
  '/change-password',
  protect,
  AuthController.changePassword
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post(
  '/logout',
  protect,
  AuthController.logout
);

router.post('/forgot-password', validators.forgotPassword, validate, AuthController.forgotPassword);
router.post('/verify-reset-otp', validators.verifyResetOtp, validate, AuthController.verifyResetOtp);
router.post('/reset-password', validators.resetPassword, validate, AuthController.resetPassword);

module.exports = router;