const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * JWT Utility Functions
 */
class JWTUtil {
  /**
   * Generate JWT token
   * @param {Object} payload - Data to encode in token
   * @returns {String} - JWT token
   */
  static generateToken(payload) {
    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpire,
    });
  }

  /**
   * Verify JWT token
   * @param {String} token - JWT token to verify
   * @returns {Object} - Decoded token payload
   */
  static verifyToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Decode JWT token without verification
   * @param {String} token - JWT token
   * @returns {Object} - Decoded token
   */
  static decodeToken(token) {
    return jwt.decode(token);
  }

  /**
   * Generate access token for user
   * @param {Object} user - User object
   * @returns {String} - JWT token
   */
  static generateAccessToken(user) {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    return this.generateToken(payload);
  }
}

module.exports = JWTUtil;