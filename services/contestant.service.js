const prisma = require('../config/database');
const { deleteFile } = require('../middlewares/upload.middleware');
const { ROLES, RESOURCE_TYPES } = require('../config/constants');
const PermissionService = require('./permission.service'); // ✅ ADD THIS

/**
 * Contestant Service
 */
class ContestantService {
  /**
   * Create new contestant
   */
  static async createContestant(userId, contestantData, photoFile = null, userRole = null) {
    const { categoryId, name, bio, order } = contestantData;

    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        throw new Error('Category not found');
      }

      const parsedOrder = Number(order) || 0;

      const contestant = await prisma.contestant.create({
        data: {
          categoryId,
          userId,
          name,
          bio,
          photo: photoFile,
          order: parsedOrder,
          voteCount: 0,
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              contest: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
      });

      return contestant;
    }

    // Verify category belongs to user
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (category) {
      const parsedOrder = Number(order) || 0;

      const contestant = await prisma.contestant.create({
        data: {
          categoryId,
          userId,
          name,
          bio,
          photo: photoFile,
          order: parsedOrder,
          voteCount: 0,
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              contest: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
      });

      return contestant;
    }

    // ✅ NEW: Check delegated permission
    const existingCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { contestId: true },
    });

    if (!existingCategory) {
      throw new Error('Category not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      categoryId,
      'create'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingCategory.contestId,
      'create'
    );

    if (!hasPermission && !hasContestPermission) {
      throw new Error('Category not found or you do not have access');
    }

    const parsedOrder = Number(order) || 0;

    const contestant = await prisma.contestant.create({
      data: {
        categoryId,
        userId,
        name,
        bio,
        photo: photoFile,
        order: parsedOrder,
        voteCount: 0,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            contest: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });

    return contestant;
  }

  /**
   * Get contestants for a category
   */
  static async getCategoryContestants(categoryId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        throw new Error('Category not found');
      }

      const contestants = await prisma.contestant.findMany({
        where: { categoryId },
        include: {
          _count: {
            select: {
              votes: true,
            },
          },
        },
        orderBy: { order: 'asc' },
      });

      return contestants;
    }

    // Verify category belongs to user
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (category) {
      const contestants = await prisma.contestant.findMany({
        where: { categoryId },
        include: {
          _count: {
            select: {
              votes: true,
            },
          },
        },
        orderBy: { order: 'asc' },
      });

      return contestants;
    }

    // ✅ NEW: Check delegated permission
    const existingCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { contestId: true },
    });

    if (!existingCategory) {
      throw new Error('Category not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      categoryId,
      'view'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingCategory.contestId,
      'view'
    );

    if (!hasPermission && !hasContestPermission) {
      throw new Error('Category not found or you do not have access');
    }

    const contestants = await prisma.contestant.findMany({
      where: { categoryId },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    return contestants;
  }

  /**
   * Get contestant by ID
   */
  static async getContestantById(contestantId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contestant = await prisma.contestant.findUnique({
        where: { id: contestantId },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              contest: {
                select: {
                  id: true,
                  title: true,
                  status: true,
                },
              },
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      if (!contestant) {
        throw new Error('Contestant not found');
      }

      return contestant;
    }

    // Check ownership
    const contestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        userId,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            contest: {
              select: {
                id: true,
                title: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    if (contestant) {
      return contestant;
    }

    // ✅ NEW: Check delegated permission
    const existingContestant = await prisma.contestant.findUnique({
      where: { id: contestantId },
      select: {
        categoryId: true,
        category: {
          select: {
            contestId: true,
          },
        },
      },
    });

    if (!existingContestant) {
      throw new Error('Contestant not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTESTANT,
      contestantId,
      'view'
    );

    const hasCategoryPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      existingContestant.categoryId,
      'view'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingContestant.category.contestId,
      'view'
    );

    if (!hasPermission && !hasCategoryPermission && !hasContestPermission) {
      throw new Error('Contestant not found or you do not have access');
    }

    const fullContestant = await prisma.contestant.findUnique({
      where: { id: contestantId },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            contest: {
              select: {
                id: true,
                title: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    return fullContestant;
  }

  /**
   * Update contestant
   */
  static async updateContestant(contestantId, userId, updateData, photoFile = null, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const existingContestant = await prisma.contestant.findUnique({
        where: { id: contestantId },
      });

      if (!existingContestant) {
        throw new Error('Contestant not found');
      }

      if (photoFile && existingContestant.photo) {
        deleteFile(existingContestant.photo);
      }

      const updatedContestant = await prisma.contestant.update({
        where: { id: contestantId },
        data: {
          ...updateData,
          ...(photoFile && { photo: photoFile }),
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      return updatedContestant;
    }

    // Check ownership
    const existingContestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        userId,
      },
    });

    if (existingContestant) {
      if (photoFile && existingContestant.photo) {
        deleteFile(existingContestant.photo);
      }

      const updatedContestant = await prisma.contestant.update({
        where: { id: contestantId },
        data: {
          ...updateData,
          ...(photoFile && { photo: photoFile }),
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      return updatedContestant;
    }

    // ✅ NEW: Check delegated permission
    const contestant = await prisma.contestant.findUnique({
      where: { id: contestantId },
      select: {
        photo: true,
        categoryId: true,
        category: {
          select: {
            contestId: true,
          },
        },
      },
    });

    if (!contestant) {
      throw new Error('Contestant not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTESTANT,
      contestantId,
      'edit'
    );

    const hasCategoryPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      contestant.categoryId,
      'edit'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestant.category.contestId,
      'edit'
    );

    if (!hasPermission && !hasCategoryPermission && !hasContestPermission) {
      throw new Error('Contestant not found or you do not have access');
    }

    if (photoFile && contestant.photo) {
      deleteFile(contestant.photo);
    }

    const updatedContestant = await prisma.contestant.update({
      where: { id: contestantId },
      data: {
        ...updateData,
        ...(photoFile && { photo: photoFile }),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    return updatedContestant;
  }

  /**
   * Delete contestant
   */
  static async deleteContestant(contestantId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contestant = await prisma.contestant.findUnique({
        where: { id: contestantId },
        include: {
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      if (!contestant) {
        throw new Error('Contestant not found');
      }

      if (contestant._count.votes > 0) {
        throw new Error('Cannot delete contestant with existing votes');
      }

      if (contestant.photo) {
        deleteFile(contestant.photo);
      }

      await prisma.contestant.delete({
        where: { id: contestantId },
      });

      return { message: 'Contestant deleted successfully' };
    }

    // Check ownership
    const contestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        userId,
      },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    if (contestant) {
      if (contestant._count.votes > 0) {
        throw new Error('Cannot delete contestant with existing votes');
      }

      if (contestant.photo) {
        deleteFile(contestant.photo);
      }

      await prisma.contestant.delete({
        where: { id: contestantId },
      });

      return { message: 'Contestant deleted successfully' };
    }

    // ✅ NEW: Check delegated permission
    const existingContestant = await prisma.contestant.findUnique({
      where: { id: contestantId },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
        category: {
          select: {
            id: true,
            contestId: true,
          },
        },
      },
    });

    if (!existingContestant) {
      throw new Error('Contestant not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTESTANT,
      contestantId,
      'delete'
    );

    const hasCategoryPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      existingContestant.category.id,
      'delete'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingContestant.category.contestId,
      'delete'
    );

    if (!hasPermission && !hasCategoryPermission && !hasContestPermission) {
      throw new Error('Contestant not found or you do not have access');
    }

    if (existingContestant._count.votes > 0) {
      throw new Error('Cannot delete contestant with existing votes');
    }

    if (existingContestant.photo) {
      deleteFile(existingContestant.photo);
    }

    await prisma.contestant.delete({
      where: { id: contestantId },
    });

    return { message: 'Contestant deleted successfully' };
  }

  /**
   * Reorder contestants
   */
  static async reorderContestants(userId, orderedIds, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contestants = await prisma.contestant.findMany({
        where: {
          id: { in: orderedIds },
        },
      });

      if (contestants.length !== orderedIds.length) {
        throw new Error('Some contestants not found');
      }

      const updatePromises = orderedIds.map((contestantId, index) =>
        prisma.contestant.update({
          where: { id: contestantId },
          data: { order: index },
        })
      );

      await Promise.all(updatePromises);

      return { message: 'Contestants reordered successfully' };
    }

    // Verify all contestants belong to user
    const contestants = await prisma.contestant.findMany({
      where: {
        id: { in: orderedIds },
        userId,
      },
    });

    if (contestants.length === orderedIds.length) {
      const updatePromises = orderedIds.map((contestantId, index) =>
        prisma.contestant.update({
          where: { id: contestantId },
          data: { order: index },
        })
      );

      await Promise.all(updatePromises);

      return { message: 'Contestants reordered successfully' };
    }

    // ✅ NEW: Check delegated permissions
    const allContestants = await prisma.contestant.findMany({
      where: {
        id: { in: orderedIds },
      },
      select: {
        id: true,
        categoryId: true,
        category: {
          select: {
            contestId: true,
          },
        },
      },
    });

    if (allContestants.length !== orderedIds.length) {
      throw new Error('Some contestants not found');
    }

    for (const contestant of allContestants) {
      const hasPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.CONTESTANT,
        contestant.id,
        'edit'
      );

      const hasCategoryPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.CATEGORY,
        contestant.categoryId,
        'edit'
      );

      const hasContestPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.CONTEST,
        contestant.category.contestId,
        'edit'
      );

      if (!hasPermission && !hasCategoryPermission && !hasContestPermission) {
        throw new Error('Some contestants not found or you do not have access');
      }
    }

    const updatePromises = orderedIds.map((contestantId, index) =>
      prisma.contestant.update({
        where: { id: contestantId },
        data: { order: index },
      })
    );

    await Promise.all(updatePromises);

    return { message: 'Contestants reordered successfully' };
  }

  /**
   * Get contestant statistics
   */
  static async getContestantStats(contestantId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contestant = await prisma.contestant.findUnique({
        where: { id: contestantId },
      });

      if (!contestant) {
        throw new Error('Contestant not found');
      }
    } else {
      // Check ownership
      const contestant = await prisma.contestant.findFirst({
        where: {
          id: contestantId,
          userId,
        },
      });

      if (!contestant) {
        // Check delegated permission
        const existingContestant = await prisma.contestant.findUnique({
          where: { id: contestantId },
          select: {
            categoryId: true,
            category: {
              select: {
                contestId: true,
              },
            },
          },
        });

        if (!existingContestant) {
          throw new Error('Contestant not found');
        }

        const hasPermission = await PermissionService.hasPermission(
          userId,
          RESOURCE_TYPES.CONTESTANT,
          contestantId,
          'view'
        );

        const hasCategoryPermission = await PermissionService.hasPermission(
          userId,
          RESOURCE_TYPES.CATEGORY,
          existingContestant.categoryId,
          'view'
        );

        const hasContestPermission = await PermissionService.hasPermission(
          userId,
          RESOURCE_TYPES.CONTEST,
          existingContestant.category.contestId,
          'view'
        );

        if (!hasPermission && !hasCategoryPermission && !hasContestPermission) {
          throw new Error('Contestant not found or you do not have access');
        }
      }
    }

    // Get vote statistics
    const voteStats = await prisma.vote.aggregate({
      where: { contestantId },
      _count: true,
      _sum: { voteCount: true },
    });

    // Get recent votes
    const recentVotes = await prisma.vote.findMany({
      where: { contestantId },
      select: {
        id: true,
        voteCount: true,
        voterName: true,
        voterEmail: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return {
      totalVotes: voteStats._sum.voteCount || 0,
      totalTransactions: voteStats._count,
      recentVotes,
    };
  }
}

module.exports = ContestantService;