// ============================================
// controllers/superadmin.controller.js
// Super Admin Controller (Updated for User = Host)
// ============================================

const userRepository = require('../repositories/user.repository');
const contestRepository = require('../repositories/contest.repository');
const voteRepository = require('../repositories/vote.repository');
const paymentRepository = require('../repositories/payment.repository');
const smsService = require('../services/sms.service');

class SuperAdminController {
  // ============================================
  // USER MANAGEMENT
  // ============================================
  
  async getAllUsers(req, res) {
    try {
      const users = await userRepository.findAll();
      
      // Remove passwords
      const sanitizedUsers = users.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      
      res.json({
        success: true,
        data: sanitizedUsers,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getPendingUsers(req, res) {
    try {
      const users = await userRepository.findPendingApprovals();
      
      const sanitizedUsers = users.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      
      res.json({
        success: true,
        data: sanitizedUsers,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getUser(req, res) {
    try {
      const { id } = req.params;
      const user = await userRepository.findById(id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }
      
      delete user.password;
      
      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async createUser(req, res) {
    try {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(req.body.password, 10);
      
      const user = await userRepository.createUser({
        ...req.body,
        password: hashedPassword,
        isApproved: true,
        approvalStatus: 'APPROVED',
        approvedBy: req.user.id,
        approvedAt: new Date(),
      });
      
      delete user.password;
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const user = await userRepository.update(id, req.body);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }
      
      delete user.password;
      
      res.json({
        success: true,
        message: 'User updated successfully',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      await userRepository.delete(id);
      
      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async verifyUser(req, res) {
    try {
      const { id } = req.params;
      const user = await userRepository.update(id, { isVerified: true });
      
      delete user.password;
      
      res.json({
        success: true,
        message: 'User verified successfully',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async approveUser(req, res) {
    try {
      const { id } = req.params;
      const user = await userRepository.approveUser(id, req.user.id);
      
      // Send approval SMS
      if (user.phone) {
        try {
          await smsService.sendUserApprovalSMS(
            user.phone,
            `${user.firstName} ${user.lastName}`
          );
        } catch (error) {
          console.error('Failed to send approval SMS:', error);
        }
      }
      
      // Send to company phone too
      if (user.companyPhone && user.companyPhone !== user.phone) {
        try {
          await smsService.sendUserApprovalSMS(
            user.companyPhone,
            user.companyName
          );
        } catch (error) {
          console.error('Failed to send company approval SMS:', error);
        }
      }
      
      delete user.password;
      
      res.json({
        success: true,
        message: 'User and company approved successfully',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  async rejectUser(req, res) {
    try {
      const { id } = req.params;
      const { rejectionReason } = req.body;
      
      if (!rejectionReason) {
        return res.status(400).json({
          success: false,
          message: 'Rejection reason is required',
        });
      }
      
      const user = await userRepository.rejectUser(id, rejectionReason, req.user.id);
      
      // Send rejection SMS
      if (user.phone) {
        try {
          await smsService.sendUserRejectionSMS(
            user.phone,
            `${user.firstName} ${user.lastName}`,
            rejectionReason
          );
        } catch (error) {
          console.error('Failed to send rejection SMS:', error);
        }
      }
      
      delete user.password;
      
      res.json({
        success: true,
        message: 'User registration rejected',
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ============================================
  // CONTEST MANAGEMENT
  // ============================================

  async getAllContests(req, res) {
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

  async updateContestStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      const contest = await contestRepository.update(id, { status });
      
      res.json({
        success: true,
        message: 'Contest status updated successfully',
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
      const { id } = req.params;
      await contestRepository.delete(id);
      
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

  // ============================================
  // ANALYTICS
  // ============================================

  async getSystemAnalytics(req, res) {
    try {
      const totalUsers = await userRepository.count();
      const totalContests = await contestRepository.count();
      const totalVotes = await voteRepository.count();
      const totalRevenue = await paymentRepository.getTotalRevenue();
      
      res.json({
        success: true,
        data: {
          totalUsers,
          totalContests,
          totalVotes,
          totalRevenue,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getGlobalAnalytics(req, res) {
    try {
      const analytics = {
        users: {
          total: await userRepository.count(),
          pending: await userRepository.count({ approvalStatus: 'PENDING' }),
          approved: await userRepository.count({ approvalStatus: 'APPROVED' }),
          rejected: await userRepository.count({ approvalStatus: 'REJECTED' }),
        },
        contests: {
          total: await contestRepository.count(),
          active: await contestRepository.count({ status: 'ACTIVE' }),
          draft: await contestRepository.count({ status: 'DRAFT' }),
          ended: await contestRepository.count({ status: 'ENDED' }),
        },
        votes: {
          total: await voteRepository.count(),
          today: await voteRepository.countToday(),
          thisWeek: await voteRepository.countThisWeek(),
          thisMonth: await voteRepository.countThisMonth(),
        },
        revenue: {
          total: await paymentRepository.getTotalRevenue(),
          pending: await paymentRepository.getTotalRevenue({ status: 'PENDING' }),
          completed: await paymentRepository.getTotalRevenue({ status: 'COMPLETED' }),
        },
      };
      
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

  async getContestDetailedAnalytics(req, res) {
    try {
      const { contestId } = req.params;
      
      const contest = await contestRepository.findById(contestId);
      if (!contest) {
        return res.status(404).json({
          success: false,
          message: 'Contest not found',
        });
      }
      
      const totalVotes = await voteRepository.count({ contestId });
      const totalRevenue = await paymentRepository.getTotalRevenue({ contestId });
      
      res.json({
        success: true,
        data: {
          contest,
          totalVotes,
          totalRevenue,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getDatabaseHealth(req, res) {
    try {
      // Simple health check
      const isHealthy = await userRepository.findAll().then(() => true).catch(() => false);
      
      res.json({
        success: true,
        data: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ============================================
  // TRANSACTIONS & PAYMENTS
  // ============================================

  async getAllTransactions(req, res) {
    try {
      const transactions = await paymentRepository.findAll();
      
      res.json({
        success: true,
        data: transactions,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // ============================================
  // VOTES
  // ============================================

  async getAllVotes(req, res) {
    try {
      const votes = await voteRepository.findAll();
      
      res.json({
        success: true,
        data: votes,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new SuperAdminController();