const prisma = require('../config/database');
const { DEFAULT_PAGE_SIZE, CONTEST_STATUS } = require('../config/constants');
const { deleteFile } = require('../middlewares/upload.middleware');

/**
 * Contest Service
 */
class ContestService {
  /**
   * Create new contest
   * @param {String} userId - Owner user ID
   * @param {Object} contestData - Contest data
   * @param {String} bannerFile - Banner file path (optional)
   * @returns {Object} - Created contest
   */
  static async createContest(userId, contestData, bannerFile = null) {
    const { hostId, title, description, startDate, endDate, votePrice } = contestData;

    // Verify host belongs to user
    const host = await prisma.host.findFirst({
      where: {
        id: hostId,
        userId,
      },
    });

    if (!host) {
      throw new Error('Host not found or you do not have access');
    }

    // Create contest
    const contest = await prisma.contest.create({
      data: {
        hostId,
        userId,
        title,
        description,
        banner: bannerFile,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        votePrice: parseFloat(votePrice) || 0,
        status: CONTEST_STATUS.DRAFT,
      },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            logo: true,
          },
        },
        _count: {
          select: {
            categories: true,
            votes: true,
          },
        },
      },
    });

    return contest;
  }

  /**
 * Get all active contests for public viewing
 * @returns {Array} - Active contests
 */
static async getPublicContests() {
  const now = new Date();
  
  const contests = await prisma.contest.findMany({
    where: {
      status: CONTEST_STATUS.ACTIVE,
      OR: [
        { endDate: null }, // No end date set
        { endDate: { gte: now } }, // End date in future
      ],
    },
    select: {
      id: true,
      title: true,
      description: true,
      banner: true,
      votePrice: true,
      startDate: true,
      endDate: true,
      status: true,
      showResults: true,
      host: {
        select: {
          id: true,
          name: true,
          logo: true,
        },
      },
      _count: {
        select: {
          categories: true,
          votes: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return contests;
}

  /**
   * Get contests for current user
   * @param {String} userId - User ID
   * @param {Object} filters - Filter options
   * @returns {Object} - Contests list with pagination
   */
  static async getUserContests(userId, filters = {}) {
    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      status,
      hostId,
      search,
    } = filters;

    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    // Build where clause
    const where = { userId };

    if (status) {
      where.status = status;
    }

    if (hostId) {
      where.hostId = hostId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    // Get contests and total count
    const [contests, total] = await Promise.all([
      prisma.contest.findMany({
        where,
        include: {
          host: {
            select: {
              id: true,
              name: true,
              logo: true,
            },
          },
          _count: {
            select: {
              categories: true,
              votes: true,
              payments: true,
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contest.count({ where }),
    ]);

    return {
      contests,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /**
   * Get contest by ID (with ownership check)
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Contest details
   */
  static async getContestById(contestId, userId) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            logo: true,
          },
        },
        categories: {
          include: {
            _count: {
              select: {
                contestants: true,
                votes: true,
              },
            },
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            categories: true,
            votes: true,
            payments: true,
          },
        },
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    return contest;
  }

  /**
   * Get public contest details (for voting)
   * @param {String} contestId - Contest ID
   * @returns {Object} - Public contest details
   */
  static async getPublicContest(contestId) {
    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            logo: true,
            description: true,
          },
        },
        categories: {
          where: {
            contestants: {
              some: {},
            },
          },
          include: {
            contestants: {
              select: {
                id: true,
                name: true,
                photo: true,
                bio: true,
                voteCount: true,
                order: true,
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!contest) {
      throw new Error('Contest not found');
    }

    // Check if contest is active
    if (contest.status !== CONTEST_STATUS.ACTIVE) {
      throw new Error('Contest is not currently active');
    }

    // Check if contest has ended
    if (contest.endDate && new Date(contest.endDate) < new Date()) {
      throw new Error('Contest has ended');
    }

    // Hide vote counts if showResults is false
    if (!contest.showResults) {
      contest.categories.forEach((category) => {
        category.contestants.forEach((contestant) => {
          delete contestant.voteCount;
        });
      });
    }

    return contest;
  }

  /**
   * Update contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {Object} updateData - Data to update
   * @param {String} bannerFile - New banner file path (optional)
   * @returns {Object} - Updated contest
   */
  static async updateContest(contestId, userId, updateData, bannerFile = null) {
    // Check if contest exists and user owns it
    const existingContest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
    });

    if (!existingContest) {
      throw new Error('Contest not found or you do not have access');
    }

    // If new banner is uploaded, delete old banner
    if (bannerFile && existingContest.banner) {
      deleteFile(existingContest.banner);
    }

    // Prepare update data
    const data = { ...updateData };

    if (bannerFile) {
      data.banner = bannerFile;
    }

    if (data.startDate) {
      data.startDate = new Date(data.startDate);
    }

    if (data.endDate) {
      data.endDate = new Date(data.endDate);
    }

    if (data.votePrice !== undefined) {
      data.votePrice = parseFloat(data.votePrice);
    }

    // Update contest
    const updatedContest = await prisma.contest.update({
      where: { id: contestId },
      data,
      include: {
        host: {
          select: {
            id: true,
            name: true,
            logo: true,
          },
        },
        _count: {
          select: {
            categories: true,
            votes: true,
            payments: true,
          },
        },
      },
    });

    return updatedContest;
  }

  /**
   * Delete contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   */
  static async deleteContest(contestId, userId) {
    // Check if contest exists and user owns it
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
      include: {
        _count: {
          select: {
            votes: true,
            payments: true,
          },
        },
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    // Check if contest has votes or payments
    if (contest._count.votes > 0 || contest._count.payments > 0) {
      throw new Error('Cannot delete contest with existing votes or payments');
    }

    // Delete banner file if exists
    if (contest.banner) {
      deleteFile(contest.banner);
    }

    // Delete contest (categories and contestants will cascade)
    await prisma.contest.delete({
      where: { id: contestId },
    });

    return { message: 'Contest deleted successfully' };
  }

  /**
   * Pause/Resume contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Updated contest
   */
  static async togglePauseContest(contestId, userId) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    const updatedContest = await prisma.contest.update({
      where: { id: contestId },
      data: {
        isPaused: !contest.isPaused,
      },
    });

    return updatedContest;
  }

  /**
   * Toggle show/hide results
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Updated contest
   */
  static async toggleShowResults(contestId, userId) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    const updatedContest = await prisma.contest.update({
      where: { id: contestId },
      data: {
        showResults: !contest.showResults,
      },
    });

    return updatedContest;
  }

  /**
   * Get contest statistics
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Contest statistics
   */
  static async getContestStats(contestId, userId) {
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        userId,
      },
    });

    if (!contest) {
      throw new Error('Contest not found or you do not have access');
    }

    // Get statistics
    const [totalVotes, totalPayments, totalCategories, totalContestants] = await Promise.all([
      prisma.vote.count({ where: { contestId } }),
      prisma.payment.aggregate({
        where: { contestId },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.category.count({ where: { contestId } }),
      prisma.contestant.count({
        where: {
          category: {
            contestId,
          },
        },
      }),
    ]);

    // Get daily votes (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyVotes = await prisma.vote.groupBy({
      by: ['createdAt'],
      where: {
        contestId,
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      _count: true,
    });

    return {
      totalVotes,
      totalPayments: totalPayments._count,
      totalRevenue: totalPayments._sum.amount || 0,
      totalCategories,
      totalContestants,
      dailyVotes,
    };
  }

  /**
   * Get all contests (Super Admin)
   * @param {Object} filters - Filter options
   * @returns {Object} - All contests with pagination
   */
  static async getAllContests(filters = {}) {
    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      status,
      search,
    } = filters;

    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    // Build where clause
    const where = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    // Get contests and total count
    const [contests, total] = await Promise.all([
      prisma.contest.findMany({
        where,
        include: {
          host: {
            select: {
              id: true,
              name: true,
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          _count: {
            select: {
              categories: true,
              votes: true,
              payments: true,
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contest.count({ where }),
    ]);

    return {
      contests,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }
}

module.exports = ContestService;