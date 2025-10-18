// ============================================
// controllers/analytics.controller.js
// Analytics Controller
// ============================================

const analyticsService = require('../services/analytics.service');

class AnalyticsController {
  // Get contest analytics
  async getContestAnalytics(req, res) {
    try {
      const analytics = await analyticsService.getContestAnalytics(
        req.params.contestId,
        req.user.id
      );

      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      console.error('Get contest analytics error:', error);
      const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get daily analytics
  async getDailyAnalytics(req, res) {
    try {
      const { date } = req.query;
      const analytics = await analyticsService.getDailyAnalytics(
        req.params.contestId,
        date,
        req.user.id
      );

      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      console.error('Get daily analytics error:', error);
      const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get payment analytics
  async getPaymentAnalytics(req, res) {
    try {
      const analytics = await analyticsService.getPaymentAnalytics(
        req.params.contestId,
        req.user.id
      );

      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      console.error('Get payment analytics error:', error);
      const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get voter history
  async getVoterHistory(req, res) {
    try {
      const voters = await analyticsService.getVoterHistory(
        req.params.contestId,
        req.user.id
      );

      res.json({
        success: true,
        data: voters,
      });
    } catch (error) {
      console.error('Get voter history error:', error);
      const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get voter statistics
  async getVoterStatistics(req, res) {
    try {
      const stats = await analyticsService.getVoterStatistics(
        req.params.contestId,
        req.user.id
      );

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('Get voter statistics error:', error);
      const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get global analytics (super admin only)
  async getGlobalAnalytics(req, res) {
    try {
      const analytics = await analyticsService.getGlobalAnalytics();

      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      console.error('Get global analytics error:', error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new AnalyticsController();