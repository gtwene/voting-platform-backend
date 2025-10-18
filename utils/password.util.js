const bcrypt = require('bcryptjs');

/**
 * Password Utility Functions
 */
class PasswordUtil {
  /**
   * Hash password
   * @param {String} password - Plain text password
   * @returns {Promise<String>} - Hashed password
   */
  static async hash(password) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  /**
   * Compare password with hash
   * @param {String} password - Plain text password
   * @param {String} hash - Hashed password
   * @returns {Promise<Boolean>} - True if match
   */
  static async compare(password, hash) {
    return bcrypt.compare(password, hash);
  }

  /**
   * Validate password strength
   * @param {String} password - Password to validate
   * @returns {Object} - Validation result
   */
  static validateStrength(password) {
    const errors = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

module.exports = PasswordUtil;