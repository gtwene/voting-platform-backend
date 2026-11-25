// ============================================
// services/analytics.service.js
// Analytics Service - Prisma Version (No Repositories)
// ============================================

const prisma = require('../config/database');
const { USER_ROLES, CONTEST_STATUS } = require('../config/constants');

class AnalyticsService {
  /**
   * ✅ Get global analytics (Super Admin only)
   * Returns system-wide statistics across all contests
   */
  async getGlobalAnalytics() {
    // Get all contests with related data
    const contests = await prisma.contest.findMany({
      include: {
        host: {
          select: {
            id: true,
            name: true,
            logo: true,
          },
        },
        categories: {
          include: {
            contestants: true,
          },
        },
      },
    });

    // Get all payments
    // const allPayments = await prisma.payment.findMany({
    //   where: {
    //     status: 'COMPLETED',
    //   },
    //   include: {
    //     contest: {
    //       select: {
    //         id: true,
    //         title: true,
    //       },
    //     },
    //   },
    // });

    const allPayments = await prisma.payment.findMany({
      include: {
        contest: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    const completedAllPayments = allPayments.filter(p => p.status === 'COMPLETED');
    const failedAllPayments = allPayments.filter(p => p.status === 'FAILED');
    const pendingAllPayments = allPayments.filter(p => p.status === 'PENDING');

    // Get all votes
    const allVotes = await prisma.vote.findMany({
      where: {
        status: 'COMPLETED',
      },
    });

    // Calculate total revenue
    // const totalRevenue = allPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalRevenue = completedAllPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    // Calculate total votes
    const totalVotes = allVotes.reduce((sum, v) => sum + (v.voteCount || 1), 0);

    // Build contest analytics
    const contestAnalytics = contests.map((contest) => {
      // Filter payments for this contest
      // const contestPayments = allPayments.filter(p => p.contestId === contest.id);
      // const contestVotes = allVotes.filter(v => v.contestId === contest.id);

      // // Calculate revenue for this contest
      // const revenue = contestPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      const contestPayments = allPayments.filter(p => p.contestId === contest.id);
      const contestCompletedPayments = contestPayments.filter(p => p.status === 'COMPLETED');
      const contestVotes = allVotes.filter(v => v.contestId === contest.id);

      const revenue = contestCompletedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      // Calculate vote count for this contest
      const voteCount = contestVotes.reduce((sum, v) => sum + (v.voteCount || 1), 0);

      // Count categories and contestants
      const categoryCount = contest.categories.length;
      const contestantCount = contest.categories.reduce((sum, cat) => {
        return sum + (cat.contestants ? cat.contestants.length : 0);
      }, 0);

    const contestFailedPayments  = contestPayments.filter(p => p.status === 'FAILED');
const contestPendingPayments = contestPayments.filter(p => p.status === 'PENDING');

return {
  contest: {
    id: contest.id,
    title: contest.title,
    status: contest.status,
    host: contest.host,
  },
  revenue,
  voteCount,
  paymentCount:        contestCompletedPayments.length,
  completedAmount:     contestCompletedPayments.reduce((s, p) => s + (p.amount || 0), 0),
  failedPayments:      contestFailedPayments.length,
  failedAmount:        contestFailedPayments.reduce((s, p) => s + (p.amount || 0), 0),
  pendingPayments:     contestPendingPayments.length,
  pendingAmount:       contestPendingPayments.reduce((s, p) => s + (p.amount || 0), 0),
  contestantCount,
  categoryCount,
};

      // return {
      //   contest: {
      //     id: contest.id,
      //     title: contest.title,
      //     status: contest.status,
      //     host: contest.host,
      //   },
      //   revenue,
      //   voteCount,
      //   paymentCount: contestPayments.length,
      //   contestantCount,
      //   categoryCount,
      // };
    });

    // Get recent payments (last 10)
    // const recentPayments = allPayments
    //   .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    //   .slice(0, 10);
    const recentPayments = completedAllPayments
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    // Get recent votes (last 10)
    const recentVotes = await prisma.vote.findMany({
      where: {
        status: 'COMPLETED',
      },
      include: {
        contestant: {
          select: {
            id: true,
            name: true,
            photo: true,
          },
        },
        contest: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 10,
    });

    const ussdCompleted    = completedAllPayments.filter(p => p.method === 'USSD');
const paystackCompleted = completedAllPayments.filter(p => p.method === 'PAYSTACK');

    return {
//       summary: {
//   totalContests:    contests.length,
//   activeContests:   contests.filter(c => c.status === CONTEST_STATUS.ACTIVE).length,
//   totalRevenue,
//   totalVotes,
//   totalPayments:    completedAllPayments.length,
//   completedAmount:  completedAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
//   failedPayments:   failedAllPayments.length,
//   failedAmount:     failedAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
//   pendingPayments:  pendingAllPayments.length,
//   pendingAmount:    pendingAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
// },


summary: {
  totalContests:      contests.length,
  activeContests:     contests.filter(c => c.status === CONTEST_STATUS.ACTIVE).length,
  totalRevenue,
  totalVotes,
  totalPayments:      completedAllPayments.length,
  completedAmount:    completedAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
  failedPayments:     failedAllPayments.length,
  failedAmount:       failedAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
  pendingPayments:    pendingAllPayments.length,
  pendingAmount:      pendingAllPayments.reduce((s, p) => s + (p.amount || 0), 0),
  ussdCount:          ussdCompleted.length,
  ussdAmount:         ussdCompleted.reduce((s, p) => s + (p.amount || 0), 0),
  paystackCount:      paystackCompleted.length,
  paystackAmount:     paystackCompleted.reduce((s, p) => s + (p.amount || 0), 0),
},
      contestAnalytics: contestAnalytics.sort((a, b) => b.revenue - a.revenue),
      recentActivity: {
        payments: recentPayments,
        votes: recentVotes,
      },
    };
  }

  /**
   * ✅ Get contest analytics (Company Admin)
   * Returns detailed analytics for a specific contest
   */
  async getContestAnalytics(contestId, userId, userRole = null) {
    // Verify access (contest creator or host owner)
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [{ userId }, { host: { userId } }],
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    // Get contest details
    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: {
        host: true,
        categories: {
          include: {
            contestants: true,
          },
        },
      },
    });

    if (!contest) {
      throw new Error('Contest not found');
    }

    // Get all votes for this contest
    const votes = await prisma.vote.findMany({
      where: {
        contestId,
        status: 'COMPLETED',
      },
    });

    const totalVotes = votes.reduce((sum, vote) => sum + (vote.voteCount || 1), 0);

    // Get unique voters
    const uniqueVoters = new Set();
    votes.forEach(vote => {
      const voterId = vote.userId || vote.voterEmail || vote.voterPhone;
      if (voterId) uniqueVoters.add(voterId);
    });

    // Get all payments for this contest
    const payments = await prisma.payment.findMany({
      where: { contestId },
    });

    const completedPayments = payments.filter((p) => p.status === 'COMPLETED');
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    // Get results by contestant
    const results = await prisma.contestant.findMany({
      where: {
        category: {
          contestId,
        },
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        voteCount: 'desc',
      },
    });

const failedPayments    = payments.filter(p => p.status === 'FAILED');
const pendingPayments   = payments.filter(p => p.status === 'PENDING');
const ussdCompleted     = completedPayments.filter(p => p.method === 'USSD');
const paystackCompleted = completedPayments.filter(p => p.method === 'PAYSTACK');

return {
  contest,
  totalVotes,
  uniqueVoters:        uniqueVoters.size,
  totalPayments:       completedPayments.length,
  completedPayments:   completedPayments.length,
  completedAmount:     completedPayments.reduce((s, p) => s + (p.amount || 0), 0),
  failedPayments:      failedPayments.length,
  failedAmount:        failedPayments.reduce((s, p) => s + (p.amount || 0), 0),
  pendingPayments:     pendingPayments.length,
  pendingAmount:       pendingPayments.reduce((s, p) => s + (p.amount || 0), 0),
  ussdCount:           ussdCompleted.length,
  ussdAmount:          ussdCompleted.reduce((s, p) => s + (p.amount || 0), 0),
  paystackCount:       paystackCompleted.length,
  paystackAmount:      paystackCompleted.reduce((s, p) => s + (p.amount || 0), 0),
  totalRevenue:        totalRevenue.toFixed(2),
  averageVotesPerVoter: uniqueVoters.size > 0 ? (totalVotes / uniqueVoters.size).toFixed(2) : 0,
  results,
      // return {
      //   contest,
      //   totalVotes,
      //   uniqueVoters: uniqueVoters.size,
      //   totalPayments: payments.length,
      //   completedPayments: completedPayments.length,
      //   totalRevenue: totalRevenue.toFixed(2),
      //   averageVotesPerVoter: uniqueVoters.size > 0 ? (totalVotes / uniqueVoters.size).toFixed(2) : 0,
      //   results,
    };
  }

  /**
   * ✅ Get daily analytics
   * Returns vote and payment analytics for a specific date
   */
  async getDailyAnalytics(contestId, date, userId, userRole = null) {
    // Verify access (contest creator or host owner)
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [{ userId }, { host: { userId } }],
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Get votes for the day
    const votes = await prisma.vote.findMany({
      where: {
        contestId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const totalVotes = votes.reduce((sum, vote) => sum + (vote.voteCount || 1), 0);

    // Get payments for the day
    const payments = await prisma.payment.findMany({
      where: {
        contestId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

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

  /**
   * ✅ Get payment analytics
   * Returns payment statistics grouped by method and status
   */
  async getPaymentAnalytics(contestId, userId, userRole = null) {
    // Verify access (contest creator or host owner)
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [{ userId }, { host: { userId } }],
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    const payments = await prisma.payment.findMany({
      where: { contestId },
    });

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

  /**
   * ✅ Get voter history for a contest
   * Returns all votes with voter details
   */
  async getVoterHistory(contestId, userId, userRole = null) {
    // Verify access (contest creator or host owner)
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [{ userId }, { host: { userId } }],
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    // Get all votes for this contest with user and contestant details
    const votes = await prisma.vote.findMany({
      where: { contestId },
      include: {
        contestant: {
          select: {
            id: true,
            name: true,
            photo: true,
            contestantCode: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return votes;
  }

  /**
   * ✅ Get voter statistics
   * Returns aggregated voter statistics
   */
  async getVoterStatistics(contestId, userId, userRole = null) {
    // Verify access (contest creator or host owner)
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [{ userId }, { host: { userId } }],
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    const votes = await prisma.vote.findMany({
      where: { contestId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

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