const prisma = require('../config/database');
const { DEFAULT_PAGE_SIZE, CONTEST_STATUS, ROLES, RESOURCE_TYPES } = require('../config/constants');
const { deleteFile } = require('../middlewares/upload.middleware');
const PermissionService = require('./permission.service'); // ✅ ADD THIS

/**
 * Contest Service
 */
class ContestService {
  /**
   * Create new contest
   */
  static async createContest(userId, contestData, bannerFile = null) {
    const { hostId, title, description, startDate, endDate, votePrice } = contestData;

    // Look up the host so the contest is owned by the host's owner
    const targetHost = await prisma.host.findUnique({
      where: { id: hostId },
      select: { id: true, userId: true },
    });

    if (!targetHost) {
      throw new Error('Host not found');
    }

    if (targetHost.userId !== userId) {
      // Check if user has permission to create contests for this host
      const hasPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.HOST,
        hostId,
        'create'
      );

      if (!hasPermission) {
        throw new Error('Host not found or you do not have access');
      }
    }

    // Create contest owned by the host's owner
    const contest = await prisma.contest.create({
      data: {
        hostId,
        userId: targetHost.userId,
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
   */
  static async getPublicContests() {
    const now = new Date();
    
    const contests = await prisma.contest.findMany({
      where: {
        status: CONTEST_STATUS.ACTIVE,
        OR: [
          { endDate: null },
          { endDate: { gte: now } },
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

    // Build where clause — include contests created by the user OR belonging to hosts owned by the user
    const ownershipFilter = {
      OR: [
        { userId },
        { host: { userId } },
      ],
    };

    const where = {
      AND: [
        ownershipFilter,
        ...(status ? [{ status }] : []),
        ...(hostId ? [{ hostId }] : []),
        ...(search
          ? [{
              OR: [
                { title: { contains: search } },
                { description: { contains: search } },
              ],
            }]
          : []),
      ],
    };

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
              userId: true,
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
   * ✅ MODIFY: Get contest by ID (with ownership and permission check)
   */
  static async getContestById(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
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
        throw new Error('Contest not found');
      }

      return contest;
    }

    // Check ownership (contest creator or host owner)
    const ownedContest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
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

    if (ownedContest) {
      return ownedContest;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'view'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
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
      throw new Error('Contest not found');
    }

    return contest;
  }

  /**
   * Get public contest details (for voting)
   */
  // static async getPublicContest(contestId) {
  //   const contest = await prisma.contest.findUnique({
  //     where: { id: contestId },
  //     include: {
  //       host: {
  //         select: {
  //           id: true,
  //           name: true,
  //           logo: true,
  //           description: true,
  //         },
  //       },
  //       categories: {
  //         where: {
  //           contestants: {
  //             some: {},
  //           },
  //         },
  //         include: {
  //           contestants: {
  //             select: {
  //               id: true,
  //               name: true,
  //               photo: true,
  //               bio: true,
  //               voteCount: true,
  //               order: true,
  //             },
  //             orderBy: { order: 'asc' },
  //           },
  //         },
  //         orderBy: { order: 'asc' },
  //       },
  //     },
  //   });

  //   if (!contest) {
  //     throw new Error('Contest not found');
  //   }

  //   if (contest.status !== CONTEST_STATUS.ACTIVE) {
  //     throw new Error('Contest is not currently active');
  //   }

  //   if (contest.endDate && new Date(contest.endDate) < new Date()) {
  //     throw new Error('Contest has ended');
  //   }

  //   if (!contest.showResults) {
  //     contest.categories.forEach((category) => {
  //       category.contestants.forEach((contestant) => {
  //         delete contestant.voteCount;
  //       });
  //     });
  //   }

  //   return contest;
  // }

//   static async getPublicContest(contestId) {
//   const contest = await prisma.contest.findUnique({
//     where: { id: contestId },
//     include: {
//       host: {
//         select: {
//           id: true,
//           name: true,
//           logo: true,
//           description: true,
//         },
//       },
//       categories: {
//         where: {
//           contestants: {
//             some: {},
//           },
//         },
//         include: {
//           contestants: {
//             include: {
//               // ✅ NEW: Include votes to calculate voteCount
//               votes: {
//                 where: {
//                   status: 'COMPLETED', // Only count completed votes
//                 },
//                 select: {
//                   voteCount: true, // This is the voteCount from each Vote record
//                 },
//               },
//             },
//             orderBy: { order: 'asc' },
//           },
//         },
//         orderBy: { order: 'asc' },
//       },
//     },
//   });

//   if (!contest) {
//     throw new Error('Contest not found');
//   }

//   if (contest.status !== CONTEST_STATUS.ACTIVE) {
//     throw new Error('Contest is not currently active');
//   }

//   if (contest.endDate && new Date(contest.endDate) < new Date()) {
//     throw new Error('Contest has ended');
//   }

//   // ✅ NEW: Calculate total vote counts for each contestant
//   contest.categories = contest.categories.map(category => ({
//     ...category,
//     contestants: category.contestants.map(contestant => {
//       // Sum up all voteCount from completed votes
//       const totalVotes = contestant.votes.reduce((sum, vote) => {
//         return sum + (vote.voteCount || 0);
//       }, 0);

//       // Return contestant without the votes array, but with calculated voteCount
//       const { votes, ...contestantData } = contestant;
      
//       return {
//         ...contestantData,
//         voteCount: totalVotes,
//       };
//     }),
//   }));

//   // If results should be hidden, remove vote counts
//   if (!contest.showResults) {
//     contest.categories.forEach((category) => {
//       category.contestants.forEach((contestant) => {
//         delete contestant.voteCount;
//       });
//     });
//   }

//   return contest;
// }

// static async getPublicContest(contestId) {
//   const contest = await prisma.contest.findUnique({
//     where: { id: contestId },
//     include: {
//       host: {
//         select: {
//           id: true,
//           name: true,
//           logo: true,
//           description: true,
//         },
//       },
//       categories: {
//         where: {
//           contestants: {
//             some: {},
//           },
//         },
//         include: {
//           contestants: {
//             select: {
//               id: true,
//               name: true,
//               photo: true,
//               bio: true,
//               voteCount: true,
//               order: true,
//               contestantCode: true,  
//               categoryId: true,
//               userId: true,
//               createdAt: true,
//               updatedAt: true,
//             },
//             orderBy: { order: 'asc' },
//           },
//         },
//         orderBy: { order: 'asc' },
//       },
//     },
//   });

//   if (!contest) {
//     throw new Error('Contest not found');
//   }

//   if (contest.status !== CONTEST_STATUS.ACTIVE) {
//     throw new Error('Contest is not currently active');
//   }

//   if (contest.endDate && new Date(contest.endDate) < new Date()) {
//     throw new Error('Contest has ended');
//   }

//   // If results should be hidden, remove vote counts
//   if (!contest.showResults) {
//     contest.categories.forEach((category) => {
//       category.contestants.forEach((contestant) => {
//         delete contestant.voteCount;
//       });
//     });
//   }

//   return contest;
// }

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
              order: true,
              contestantCode: true,
              categoryId: true,
              userId: true,
              createdAt: true,
              updatedAt: true,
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

  if (contest.status !== CONTEST_STATUS.ACTIVE) {
    throw new Error('Contest is not currently active');
  }

  if (contest.endDate && new Date(contest.endDate) < new Date()) {
    throw new Error('Contest has ended');
  }

  // ✅ Calculate real-time vote counts from Vote table
  const contestantIds = contest.categories.flatMap(
    category => category.contestants.map(c => c.id)
  );

  const voteAggregates = await prisma.vote.groupBy({
    by: ['contestantId'],
    where: {
      contestantId: { in: contestantIds },
      status: 'COMPLETED',
    },
    _sum: {
      voteCount: true,
    },
  });

  // Create a map of contestantId -> total vote count
  const voteCountMap = new Map(
    voteAggregates.map(v => [v.contestantId, v._sum.voteCount || 0])
  );

  // Add vote counts to contestants
  contest.categories.forEach(category => {
    category.contestants.forEach(contestant => {
      contestant.voteCount = voteCountMap.get(contestant.id) || 0;
    });
  });

  // If results should be hidden, remove vote counts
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
   * ✅ MODIFY: Update contest
   */
  static async updateContest(contestId, userId, updateData, bannerFile = null, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const existingContest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!existingContest) {
        throw new Error('Contest not found');
      }

      if (bannerFile && existingContest.banner) {
        deleteFile(existingContest.banner);
      }

      const data = { ...updateData };
      if (bannerFile) data.banner = bannerFile;
      if (data.startDate) data.startDate = new Date(data.startDate);
      if (data.endDate) data.endDate = new Date(data.endDate);
      if (data.votePrice !== undefined) data.votePrice = parseFloat(data.votePrice);

      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data,
        include: {
          host: {
            select: {
              id: true,
              name: true,
              logo: true,
              userId: true,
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

    // Check ownership (contest creator or host owner)
    const existingContest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
      },
    });

    if (existingContest) {
      if (bannerFile && existingContest.banner) {
        deleteFile(existingContest.banner);
      }

      const data = { ...updateData };
      if (bannerFile) data.banner = bannerFile;
      if (data.startDate) data.startDate = new Date(data.startDate);
      if (data.endDate) data.endDate = new Date(data.endDate);
      if (data.votePrice !== undefined) data.votePrice = parseFloat(data.votePrice);

      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data,
        include: {
          host: {
            select: {
              id: true,
              name: true,
              logo: true,
              userId: true,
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

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'edit'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
    });

    if (bannerFile && contest.banner) {
      deleteFile(contest.banner);
    }

    const data = { ...updateData };
    if (bannerFile) data.banner = bannerFile;
    if (data.startDate) data.startDate = new Date(data.startDate);
    if (data.endDate) data.endDate = new Date(data.endDate);
    if (data.votePrice !== undefined) data.votePrice = parseFloat(data.votePrice);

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



  // ─────────────────────────────────────────────────────────────────────────────
// ADD THIS METHOD to ContestService class in contest.service.js
// Place it right after the getPublicContest method
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get contest results for admin dashboard
 * Bypasses: status check, endDate check, showResults restriction
 * Only accessible to authenticated admins who own the contest
 */
static async getContestResults(contestId, userId, userRole = null) {
  // Build where clause based on role
  const where = userRole === ROLES.SUPER_ADMIN
    ? { id: contestId }
    : {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
      };

  // If not super admin, check ownership first
  if (userRole !== ROLES.SUPER_ADMIN) {
    const owned = await prisma.contest.findFirst({ where });
    if (!owned) {
      // Check delegated permission
      const hasPermission = await PermissionService.hasPermission(
        userId, RESOURCE_TYPES.CONTEST, contestId, 'view'
      );
      if (!hasPermission) {
        throw new Error('Contest not found or you do not have access');
      }
    }
  }

  // Fetch contest with all categories and contestants
  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
    include: {
      host: {
        select: { id: true, name: true, logo: true, description: true },
      },
      categories: {
        where: { contestants: { some: {} } },
        include: {
          contestants: {
            select: {
              id: true, name: true, photo: true, bio: true,
              order: true, contestantCode: true,
              categoryId: true, userId: true,
            },
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!contest) throw new Error('Contest not found');

  // Calculate real-time vote counts (same as getPublicContest)
  const contestantIds = contest.categories.flatMap(
    cat => cat.contestants.map(c => c.id)
  );

  const voteAggregates = await prisma.vote.groupBy({
    by: ['contestantId'],
    where: {
      contestantId: { in: contestantIds },
      status: 'COMPLETED',
    },
    _sum: { voteCount: true },
  });

  const voteCountMap = new Map(
    voteAggregates.map(v => [v.contestantId, v._sum.voteCount || 0])
  );

  // Always attach vote counts — no showResults restriction here
  contest.categories.forEach(category => {
    category.contestants.forEach(contestant => {
      contestant.voteCount = voteCountMap.get(contestant.id) || 0;
    });
  });

  return contest;
}

  /**
   * ✅ MODIFY: Delete contest
   */
  static async deleteContest(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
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
        throw new Error('Contest not found');
      }

      // if (contest._count.votes > 0 || contest._count.payments > 0) {
      //   throw new Error('Cannot delete contest with existing votes or payments');
      // }

      if (contest.banner) {
        deleteFile(contest.banner);
      }

      await prisma.contest.delete({
        where: { id: contestId },
      });

      return { message: 'Contest deleted successfully' };
    }

    // Check ownership (contest creator or host owner)
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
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

    if (contest) {
      if (contest._count.votes > 0 || contest._count.payments > 0) {
        throw new Error('Cannot delete contest with existing votes or payments');
      }

      if (contest.banner) {
        deleteFile(contest.banner);
      }

      await prisma.contest.delete({
        where: { id: contestId },
      });

      return { message: 'Contest deleted successfully' };
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'delete'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const existingContest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: {
        _count: {
          select: {
            votes: true,
            payments: true,
          },
        },
      },
    });

    if (existingContest._count.votes > 0 || existingContest._count.payments > 0) {
      throw new Error('Cannot delete contest with existing votes or payments');
    }

    if (existingContest.banner) {
      deleteFile(existingContest.banner);
    }

    await prisma.contest.delete({
      where: { id: contestId },
    });

    return { message: 'Contest deleted successfully' };
  }

  /**
   * ✅ MODIFY: Pause/Resume contest
   */
  static async togglePauseContest(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!contest) {
        throw new Error('Contest not found');
      }

      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data: {
          isPaused: !contest.isPaused,
        },
      });

      return updatedContest;
    }

    // Check ownership (contest creator or host owner)
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
      },
    });

    if (contest) {
      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data: {
          isPaused: !contest.isPaused,
        },
      });

      return updatedContest;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'edit'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const existingContest = await prisma.contest.findUnique({
      where: { id: contestId },
    });

    const updatedContest = await prisma.contest.update({
      where: { id: contestId },
      data: {
        isPaused: !existingContest.isPaused,
      },
    });

    return updatedContest;
  }

  /**
   * ✅ MODIFY: Toggle show/hide results
   */
  static async toggleShowResults(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!contest) {
        throw new Error('Contest not found');
      }

      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data: {
          showResults: !contest.showResults,
        },
      });

      return updatedContest;
    }

    // Check ownership (contest creator or host owner)
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [
          { userId },
          { host: { userId } },
        ],
      },
    });

    if (contest) {
      const updatedContest = await prisma.contest.update({
        where: { id: contestId },
        data: {
          showResults: !contest.showResults,
        },
      });

      return updatedContest;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'edit'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const existingContest = await prisma.contest.findUnique({
      where: { id: contestId },
    });

    const updatedContest = await prisma.contest.update({
      where: { id: contestId },
      data: {
        showResults: !existingContest.showResults,
      },
    });

    return updatedContest;
  }

  /**
   * ✅ MODIFY: Get contest statistics
   */
  static async getContestStats(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!contest) {
        throw new Error('Contest not found');
      }
    } else {
      // Check ownership (contest creator or host owner)
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          OR: [
            { userId },
            { host: { userId } },
          ],
        },
      });

      if (!contest) {
        // Check delegated permission
        const hasPermission = await PermissionService.hasPermission(
          userId,
          RESOURCE_TYPES.CONTEST,
          contestId,
          'view'
        );

        if (!hasPermission) {
          throw new Error('Contest not found or you do not have access');
        }
      }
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