// ============================================
// controllers/company.controller.js
// Company Portal Controller
// ============================================

const hostRepository = require('../repositories/host.repository');
const contestRepository = require('../repositories/contest.repository');
const categoryRepository = require('../repositories/category.repository');
const contestantRepository = require('../repositories/contestant.repository');
const votingService = require('../services/vote.service');
const analyticsService = require('../services/analytics.service');

class CompanyController {
  // ==================== HOST MANAGEMENT ====================
  
  async createHost(req, res) {
    try {
      const host = await hostRepository.createHost(req.body);
      res.status(201).json({
        success: true,
        message: 'Host created successfully',
        data: host,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getHosts(req, res) {
    try {
      const hosts = await hostRepository.findAll();
      res.json({
        success: true,
        data: hosts,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getHost(req, res) {
    try {
      const host = await hostRepository.findById(req.params.id);
      if (!host) {
        return res.status(404).json({
          success: false,
          message: 'Host not found',
        });
      }
      res.json({
        success: true,
        data: host,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateHost(req, res) {
    try {
      const host = await hostRepository.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Host updated successfully',
        data: host,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteHost(req, res) {
    try {
      await hostRepository.delete(req.params.id);
      res.json({
        success: true,
        message: 'Host deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ==================== CONTEST MANAGEMENT ====================

  async createContest(req, res) {
    try {
      const contest = await contestRepository.createContest(req.body);
      res.status(201).json({
        success: true,
        message: 'Contest created successfully',
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getContests(req, res) {
    try {
      const { hostId, status } = req.query;
      const filter = {};
      
      if (hostId) filter.hostId = hostId;
      if (status) filter.status = status;

      const contests = await contestRepository.findAll(filter);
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

  async updateContest(req, res) {
    try {
      const contest = await contestRepository.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Contest updated successfully',
        data: contest,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteContest(req, res) {
    try {
      await contestRepository.delete(req.params.id);
      res.json({
        success: true,
        message: 'Contest deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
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

  // ==================== CATEGORY MANAGEMENT ====================

  async createCategory(req, res) {
    try {
      const category = await categoryRepository.createCategory(req.body);
      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: category,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getCategories(req, res) {
    try {
      const { contestId } = req.query;
      const categories = contestId
        ? await categoryRepository.findByContest(contestId)
        : await categoryRepository.findAll();
      
      res.json({
        success: true,
        data: categories,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateCategory(req, res) {
    try {
      const category = await categoryRepository.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Category updated successfully',
        data: category,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteCategory(req, res) {
    try {
      await categoryRepository.delete(req.params.id);
      res.json({
        success: true,
        message: 'Category deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ==================== CONTESTANT MANAGEMENT ====================

  async createContestant(req, res) {
    try {
      const contestant = await contestantRepository.createContestant(req.body);
      res.status(201).json({
        success: true,
        message: 'Contestant created successfully',
        data: contestant,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getContestants(req, res) {
    try {
      const { categoryId } = req.query;
      const contestants = categoryId
        ? await contestantRepository.findByCategory(categoryId)
        : await contestantRepository.findAll();
      
      res.json({
        success: true,
        data: contestants,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateContestant(req, res) {
    try {
      const contestant = await contestantRepository.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Contestant updated successfully',
        data: contestant,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteContestant(req, res) {
    try {
      await contestantRepository.delete(req.params.id);
      res.json({
        success: true,
        message: 'Contestant deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ==================== VOTE MANAGEMENT ====================

  async addManualVote(req, res) {
    try {
      const vote = await votingService.addManualVote(req.body);
      res.status(201).json({
        success: true,
        message: 'Manual vote added successfully',
        data: vote,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ==================== ANALYTICS ====================

  async getContestAnalytics(req, res) {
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

  async getDailyAnalytics(req, res) {
    try {
      const { date } = req.query;
      const analytics = await analyticsService.getDailyAnalytics(
        req.params.contestId,
        date ? new Date(date) : new Date()
      );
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

  async getPaymentAnalytics(req, res) {
    try {
      const analytics = await analyticsService.getPaymentAnalytics(req.params.contestId);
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

  async getVoterHistory(req, res) {
    try {
      const history = await votingService.getVoterHistory(req.params.contestId);
      res.json({
        success: true,
        data: history,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new CompanyController();
