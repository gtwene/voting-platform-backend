// ============================================
// services/analytics.service.js
// Analytics Service - Complete
// ============================================

const voteRepository = require('../repositories/vote.repository');
const paymentRepository = require('../repositories/payment.repository');
const contestRepository = require('../repositories/contest.repository');

class AnalyticsService {
  // ✅ Get global analytics (super admin)
  async getGlobalAnalytics() {
    const contests = await contestRepository.findAll();
    const allPayments = await paymentRepository.findAll();
    const allVotes = await voteRepository.findAll({ status: 'COMPLETED' });

    const totalRevenue = allPayments
      .filter(p => p.status === 'COMPLETED')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const totalVotes = allVotes.reduce((sum, v) => sum + (v.voteCount || 0), 0);

    const contestAnalytics = await Promise.all(
      contests.map(async (contest) => {
        const contestPayments = allPayments.filter(p => p.contestId === contest.id);
        const contestVotes = allVotes.filter(v => v.contestId === contest.id);
        
        const revenue = contestPayments
          .filter(p => p.status === 'COMPLETED')
          .reduce((sum, p) => sum + (p.amount || 0), 0);
        
        const voteCount = contestVotes.reduce((sum, v) => sum + (v.voteCount || 0), 0);

        const categories = contest.categories || [];
        const contestantCount = categories.reduce((sum, cat) => {
          return sum + (cat.contestants ? cat.contestants.length : 0);
        }, 0);

        return {
          contest: {
            id: contest.id,
            title: contest.title,
            status: contest.status,
            host: contest.host,
          },
          revenue,
          voteCount,
          paymentCount: contestPayments.filter(p => p.status === 'COMPLETED').length,
          contestantCount,
        };
      })
    );

    const recentPayments = allPayments
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(payment => ({
        ...payment,
        contest: contests.find(c => c.id === payment.contestId),
      }));

    const recentVotes = allVotes
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    const enhancedRecentVotes = await Promise.all(
      recentVotes.map(async (vote) => {
        const contest = contests.find(c => c.id === vote.contestId);
        return {
          ...vote,
          contest: contest ? { title: contest.title } : null,
          contestant: vote.contestant || null,
        };
      })
    );

    return {
      summary: {
        totalContests: contests.length,
        activeContests: contests.filter(c => c.status === 'ACTIVE').length,
        totalRevenue,
        totalVotes,
        totalPayments: allPayments.filter(p => p.status === 'COMPLETED').length,
      },
      contestAnalytics: contestAnalytics.sort((a, b) => b.revenue - a.revenue),
      recentActivity: {
        payments: recentPayments,
        votes: enhancedRecentVotes,
      },
    };
  }

  // ✅ Get contest analytics (company user)
  async getContestAnalytics(contestId, userId) {
    // Verify ownership
    await contestRepository.verifyOwnership(contestId, userId);

    const contest = await contestRepository.findById(contestId);
    
    if (!contest) {
      throw new Error('Contest not found');
    }

    // Get all votes
    const votes = await voteRepository.findByContest(contestId);
    const totalVotes = votes.reduce((sum, vote) => sum + (vote.voteCount || 1), 0);

    // Get unique voters
    const uniqueVoters = await voteRepository.countUnique({ contestId });

    // Get all payments
    const payments = await paymentRepository.findByContest(contestId);
    const completedPayments = payments.filter((p) => p.status === 'COMPLETED');
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    // Get results by contestant
    const results = await voteRepository.getContestResults(contestId);

    return {
      contest,
      totalVotes,
      uniqueVoters,
      totalPayments: payments.length,
      completedPayments: completedPayments.length,
      totalRevenue: totalRevenue.toFixed(2),
      averageVotesPerVoter: uniqueVoters > 0 ? (totalVotes / uniqueVoters).toFixed(2) : 0,
      results,
    };
  }

  // ✅ Get daily analytics
  async getDailyAnalytics(contestId, date, userId) {
    // Verify ownership
    await contestRepository.verifyOwnership(contestId, userId);

    const targetDate = date ? new Date(date) : new Date();

    const votes = await voteRepository.getDailyVotes(contestId, targetDate);
    const payments = await paymentRepository.getPaymentsByDate(contestId, targetDate);

    const totalVotes = votes.reduce((sum, vote) => sum + (vote.voteCount || 1), 0);
    const completedPayments = payments.filter((p) => p.status === 'COMPLETED');
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      date: targetDate,
      totalVotes,
      totalPayments: payments.length,
      completedPayments: completedPayments.length,
      totalRevenue: totalRevenue.toFixed(2),
      votes,
      payments,
    };
  }

  // ✅ Get payment analytics
  async getPaymentAnalytics(contestId, userId) {
    // Verify ownership
    await contestRepository.verifyOwnership(contestId, userId);

    const payments = await paymentRepository.findByContest(contestId);

    const byMethod = {};
    const byStatus = {};

    payments.forEach((payment) => {
      // Group by method
      if (!byMethod[payment.method]) {
        byMethod[payment.method] = {
          count: 0,
          total: 0,
        };
      }
      byMethod[payment.method].count++;
      byMethod[payment.method].total += payment.amount;

      // Group by status
      if (!byStatus[payment.status]) {
        byStatus[payment.status] = {
          count: 0,
          total: 0,
        };
      }
      byStatus[payment.status].count++;
      byStatus[payment.status].total += payment.amount;
    });

    return {
      totalPayments: payments.length,
      byMethod,
      byStatus,
    };
  }

  // ✅ NEW: Get voter history for a contest
  async getVoterHistory(contestId, userId) {
    // Verify ownership
    await contestRepository.verifyOwnership(contestId, userId);

    // Get all votes for this contest with user and contestant details
    const votes = await voteRepository.findByContest(contestId);

    // Sort by most recent first
    const sortedVotes = votes.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    return sortedVotes;
  }

  // ✅ Get voter statistics
  async getVoterStatistics(contestId, userId) {
    // Verify ownership
    await contestRepository.verifyOwnership(contestId, userId);

    const votes = await voteRepository.findByContest(contestId);

    const uniqueVoters = new Set();
    const voterStats = {};

    votes.forEach((vote) => {
      const voterId = vote.userId || vote.voterEmail || vote.voterPhone;
      
      if (voterId) {
        uniqueVoters.add(voterId);

        if (!voterStats[voterId]) {
          voterStats[voterId] = {
            totalVotes: 0,
            voteCount: 0,
            voterInfo: vote.userId ? vote.user : {
              email: vote.voterEmail,
              phone: vote.voterPhone,
              name: vote.voterName,
            }
          };
        }

        voterStats[voterId].totalVotes += vote.voteCount || 1;
        voterStats[voterId].voteCount++;
      }
    });

    return {
      uniqueVoters: uniqueVoters.size,
      totalVotes: votes.length,
      averageVotesPerVoter: (votes.length / (uniqueVoters.size || 1)).toFixed(2),
      voterStats: Object.values(voterStats),
    };
  }
}

module.exports = new AnalyticsService();