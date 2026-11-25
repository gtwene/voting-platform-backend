const prisma = require('../config/database');
const { CONTEST_STATUS, DEFAULT_PAGE_SIZE, USER_ROLES } = require('../config/constants');

/**
 * Vote Service
 */
class VoteService {
  /**
   * Cast vote (public or authenticated)
   * @param {Object} voteData - Vote data
   * @param {String} userId - User ID (optional, for authenticated users)
   * @param {String} ipAddress - IP address
   * @returns {Object} - Created vote
   */
  static async castVote(voteData, userId = null, ipAddress = null) {
    const {
      contestId,
      categoryId,
      contestantId,
      voteCount = 1,
      voterName,
      voterEmail,
      voterPhone,
    } = voteData;

    // Verify contest exists and is active
    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: {
        host: true,
      },
    });

    if (!contest) {
      throw new Error('Contest not found');
    }

    if (contest.status !== CONTEST_STATUS.ACTIVE) {
      throw new Error('Contest is not currently active');
    }

    if (contest.isPaused) {
      throw new Error('Voting is currently paused for this contest');
    }

    // Check if contest has ended
    if (contest.endDate && new Date(contest.endDate) < new Date()) {
      throw new Error('Contest has ended');
    }

    // Verify category belongs to contest
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        contestId,
      },
    });

    if (!category) {
      throw new Error('Category not found in this contest');
    }

    // Verify contestant belongs to category
    const contestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        categoryId,
      },
    });

    if (!contestant) {
      throw new Error('Contestant not found in this category');
    }

    // Create vote in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create vote
      const vote = await tx.vote.create({
        data: {
          contestId,
          categoryId,
          contestantId,
          userId,
          voteCount: parseInt(voteCount),
          voterName,
          voterEmail,
          voterPhone,
          ipAddress,
          status: contest.votePrice > 0 ? 'PENDING' : 'COMPLETED',
          isManual: false,
        },
        include: {
          contestant: {
            select: {
              id: true,
              name: true,
              photo: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          contest: {
            select: {
              id: true,
              title: true,
              votePrice: true,
            },
          },
        },
      });

      // If vote is free (no payment required), update contestant vote count
      if (contest.votePrice === 0) {
        await tx.contestant.update({
          where: { id: contestantId },
          data: {
            voteCount: {
              increment: parseInt(voteCount),
            },
          },
        });
      }

      return vote;
    });

    return result;
  }

  /**
   * Add manual vote (Company Admin)
   * @param {String} userId - User ID (admin)
   * @param {Object} voteData - Vote data
   * @returns {Object} - Created vote
   */
  static async addManualVote(userId, voteData) {
    const { contestId, categoryId, contestantId, voteCount = 1 } = voteData;

    // Verify contest belongs to user
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    // Verify category and contestant
    const category = await prisma.category.findFirst({
      where: { id: categoryId, contestId },
    });

    if (!category) {
      throw new Error('Category not found in this contest');
    }

    const contestant = await prisma.contestant.findFirst({
      where: { id: contestantId, categoryId },
    });

    if (!contestant) {
      throw new Error('Contestant not found in this category');
    }

    // Create manual vote and update contestant vote count
    const result = await prisma.$transaction(async (tx) => {
      const vote = await tx.vote.create({
        data: {
          contestId,
          categoryId,
          contestantId,
          userId,
          voteCount: parseInt(voteCount),
          status: 'COMPLETED',
          isManual: true,
        },
        include: {
          contestant: {
            select: {
              id: true,
              name: true,
              photo: true,
            },
          },
        },
      });

      await tx.contestant.update({
        where: { id: contestantId },
        data: {
          voteCount: {
            increment: parseInt(voteCount),
          },
        },
      });

      return vote;
    });

    return result;
  }

  /**
   * Get votes for a contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {Object} filters - Filter options
   * @returns {Object} - Votes list with pagination
   */

  static async getContestVotes(contestId, userId, userRole, filters = {}) {
    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      categoryId,
      contestantId,
      status,
    } = filters;

    // ✅ Super Admin can view all contests, others need ownership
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

    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = { contestId };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (contestantId) {
      where.contestantId = contestantId;
    }

    if (status) {
      where.status = status;
    }

    const [votes, total] = await Promise.all([
      prisma.vote.findMany({
        where,
        include: {
          contestant: {
            select: {
              id: true,
              name: true,
              photo: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          contest: {
            select: {
              id: true,
              title: true,
              host: {
                select: {
                  id: true,
                  name: true,
                },
              },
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
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.vote.count({ where }),
    ]);

    return {
      votes,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }


  /**
   * Get vote details
   * @param {String} voteId - Vote ID
   * @returns {Object} - Vote details
   */
  static async getVoteById(voteId) {
    const vote = await prisma.vote.findUnique({
      where: { id: voteId },
      include: {
        contestant: {
          select: {
            id: true,
            name: true,
            photo: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        contest: {
          select: {
            id: true,
            title: true,
            votePrice: true,
            host: {
              select: {
                id: true,
                name: true,
                logo: true,
              },
            },
          },
        },
        payment: true,
      },
    });

    if (!vote) {
      throw new Error('Vote not found');
    }

    return vote;
  }

  /**
   * Get voting statistics for contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Voting statistics
   */

  static async getVotingStats(contestId, userId, userRole) {
    // ✅ Super Admin can view all contests, others need ownership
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

    const totalVotes = await prisma.vote.aggregate({
      where: { contestId },
      _sum: { voteCount: true },
      _count: true,
    });

    const votesByCategory = await prisma.vote.groupBy({
      by: ['categoryId'],
      where: { contestId },
      _sum: { voteCount: true },
      _count: true,
    });

    const topContestants = await prisma.contestant.findMany({
      where: {
        category: {
          contestId,
        },
      },
      select: {
        id: true,
        name: true,
        photo: true,
        voteCount: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { voteCount: 'desc' },
      take: 10,
    });

    return {
      totalVotes: totalVotes._sum.voteCount || 0,
      totalTransactions: totalVotes._count,
      votesByCategory,
      topContestants,
    };
  }

  /**
   * Get daily votes for contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {Number} days - Number of days
   * @returns {Array} - Daily votes
   */

  static async getDailyVotes(contestId, userId, userRole, days = 7) {
    // ✅ Super Admin can view all contests, others need ownership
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

    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - days);

    const dailyVotes = await prisma.$queryRaw`
      SELECT 
        DATE(createdAt) as date,
        SUM(voteCount) as votes,
        COUNT(*) as transactions
      FROM votes
      WHERE contestId = ${contestId}
        AND createdAt >= ${daysAgo}
      GROUP BY DATE(createdAt)
      ORDER BY date DESC
    `;

    return dailyVotes;
  }


  /**
 * Delete a specific vote and correct contestant voteCount
 * @param {String} voteId - Vote ID to delete
 * @param {String} userId - Admin user ID
 * @param {String} userRole - Must be SUPER_ADMIN or contest owner
 */
/**
 * Delete a single vote and correct contestant voteCount
 */
static async deleteVote(voteId, userId, userRole) {
  const vote = await prisma.vote.findUnique({
    where: { id: voteId },
    include: { contestant: true, contest: true },
  });

  if (!vote) throw new Error('Vote not found');

  if (userRole !== USER_ROLES.SUPER_ADMIN) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: vote.contestId,
        OR: [{ userId }, { host: { userId } }],
      },
    });
    if (!contest) throw new Error('You do not have access to delete this vote');
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.deleteMany({ where: { voteId } });
    await tx.vote.delete({ where: { id: voteId } });

    const realCount = await tx.vote.aggregate({
      where: { contestantId: vote.contestantId, status: 'COMPLETED' },
      _sum: { voteCount: true },
    });

    await tx.contestant.update({
      where: { id: vote.contestantId },
      data: { voteCount: realCount._sum.voteCount || 0 },
    });
  });

  return {
    message: 'Vote deleted and contestant count recalculated',
    deletedVoteCount: vote.voteCount,
    contestantId: vote.contestantId,
  };
}

/**
 * Bulk delete votes by filter and recalculate affected contestants
 */
static async bulkDeleteVotes(filters, userId, userRole) {
  const { contestId, contestantId, status, ids } = filters;

  if (userRole !== USER_ROLES.SUPER_ADMIN) {
    if (!contestId) throw new Error('contestId is required');
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [{ userId }, { host: { userId } }],
      },
    });
    if (!contest) throw new Error('You do not have access to this contest');
  }

  const where = {};
  if (ids?.length)  where.id = { in: ids };
  if (contestId)    where.contestId = contestId;
  if (contestantId) where.contestantId = contestantId;
  if (status)       where.status = status;

  if (Object.keys(where).length === 0) {
    throw new Error('At least one filter is required for bulk delete');
  }

  // Preview what will be deleted
  const votesToDelete = await prisma.vote.findMany({
    where,
    select: { id: true, contestantId: true, voteCount: true },
  });

  if (votesToDelete.length === 0) throw new Error('No votes found matching the filters');

  const affectedContestantIds = [...new Set(votesToDelete.map(v => v.contestantId))];
  const totalVotesRemoved = votesToDelete.reduce((sum, v) => sum + (v.voteCount || 0), 0);
  const voteIds = votesToDelete.map(v => v.id);

  await prisma.$transaction(async (tx) => {
    await tx.payment.deleteMany({ where: { voteId: { in: voteIds } } });
    await tx.vote.deleteMany({ where: { id: { in: voteIds } } });

    for (const cId of affectedContestantIds) {
      const realCount = await tx.vote.aggregate({
        where: { contestantId: cId, status: 'COMPLETED' },
        _sum: { voteCount: true },
      });
      await tx.contestant.update({
        where: { id: cId },
        data: { voteCount: realCount._sum.voteCount || 0 },
      });
    }
  });

  return {
    message: 'Bulk delete complete',
    votesDeleted: votesToDelete.length,
    totalVotesRemoved,
    affectedContestants: affectedContestantIds.length,
  };
}

/**
 * Recalculate all contestant vote counts for a contest (no deletion)
 */
static async recalculateVoteCounts(contestId, userId, userRole) {
  if (userRole !== USER_ROLES.SUPER_ADMIN) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [{ userId }, { host: { userId } }],
      },
    });
    if (!contest) throw new Error('Contest not found or no access');
  }

  const contestants = await prisma.contestant.findMany({
    where: { category: { contestId } },
    select: { id: true, name: true, voteCount: true },
  });

  const updates = await Promise.all(
    contestants.map(async ({ id, name, voteCount: oldCount }) => {
      const result = await prisma.vote.aggregate({
        where: { contestantId: id, status: 'COMPLETED' },
        _sum: { voteCount: true },
      });
      const corrected = result._sum.voteCount || 0;

      await prisma.contestant.update({
        where: { id },
        data: { voteCount: corrected },
      });

      return { contestantId: id, name, before: oldCount, after: corrected };
    })
  );

  return {
    message: 'Vote counts recalculated successfully',
    contestants: updates,
  };
}

}

module.exports = VoteService;