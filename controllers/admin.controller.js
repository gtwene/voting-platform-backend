// ============================================
// controllers/admin.controller.js
// Administrator Dashboard Controller
// ============================================

const contestRepository = require('../repositories/contest.repository');
const analyticsService = require('../services/analytics.service');

class AdminController {
  async getContests(req, res) {
    try {
      const contests = await contestRepository.findAll();
      res.json({
        success: true,
        data: contests,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getContest(req, res) {
    try {
      const contest = await contestRepository.findById(req.params.id);
      if (!contest) {
        return res.status(404).json({
          success: false,
          message: 'Contest not found',
        });
      }
      res.json({
        success: true,
        data: contest,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async pauseContest(req, res) {
    try {
      const contest = await contestRepository.pauseContest(req.params.id);
      res.json({
        success: true,
        message: 'Contest paused successfully',
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async resumeContest(req, res) {
    try {
      const contest = await contestRepository.resumeContest(req.params.id);
      res.json({
        success: true,
        message: 'Contest resumed successfully',
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async toggleResults(req, res) {
    try {
      const { showResults } = req.body;
      const contest = await contestRepository.toggleResults(req.params.id, showResults);
      res.json({
        success: true,
        message: `Results ${showResults ? 'shown' : 'hidden'} successfully`,
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async scheduleEnd(req, res) {
    try {
      const { endDate } = req.body;
      const contest = await contestRepository.scheduleEnd(req.params.id, endDate);
      res.json({
        success: true,
        message: 'Contest end date scheduled successfully',
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getAnalytics(req, res) {
    try {
      const analytics = await analyticsService.getContestAnalytics(req.params.contestId);
      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new AdminController();