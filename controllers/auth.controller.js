const AuthService = require('../services/auth.service');
const ApiResponse = require('../utils/response.util');

/**
 * Authentication Controller
 */
class AuthController {
  /**
   * Register new user
   * POST /api/auth/register
   */
  static async register(req, res, next) {
    try {
      const result = await AuthService.register(req.body);

      return ApiResponse.success(
        res,
        201,
        'Registration successful. Your account is pending approval.',
        result
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   * POST /api/auth/login
   */
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);

      return ApiResponse.success(res, 200, 'Login successful', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user profile
   * GET /api/auth/profile
   */
  static async getProfile(req, res, next) {
    try {
      const user = await AuthService.getProfile(req.user.id);

      return ApiResponse.success(res, 200, 'Profile retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change password
   * PUT /api/auth/change-password
   */
  static async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await AuthService.changePassword(
        req.user.id,
        currentPassword,
        newPassword
      );

      return ApiResponse.success(res, 200, result.message);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update profile
   * PUT /api/auth/profile
   */
  static async updateProfile(req, res, next) {
    try {
      const updatedUser = await AuthService.updateProfile(req.user.id, req.body);

      return ApiResponse.success(res, 200, 'Profile updated successfully', updatedUser);
    } catch (error) {
      next(error);
    }
  }


  static async forgotPassword(req, res, next) {
  try {
    const { phone } = req.body;
    const result = await AuthService.forgotPassword(phone);
    return ApiResponse.success(res, 200, result.message);
  } catch (error) {
    next(error);
  }
}

static async verifyResetOtp(req, res, next) {
  try {
    const { phone, otp } = req.body;
    const result = await AuthService.verifyResetOtp(phone, otp);
    return ApiResponse.success(res, 200, result.message, { phone: result.phone });
  } catch (error) {
    next(error);
  }
}

static async resetPassword(req, res, next) {
  try {
    const { phone, newPassword } = req.body;
    const result = await AuthService.resetPassword(phone, newPassword);
    return ApiResponse.success(res, 200, result.message);
  } catch (error) {
    next(error);
  }
}

  /**
   * Logout (client-side token removal)
   * POST /api/auth/logout
   */
  static async logout(req, res) {
    return ApiResponse.success(res, 200, 'Logout successful');
  }
}

module.exports = AuthController;