const prisma = require('../config/database');
const { ROLES, RESOURCE_TYPES } = require('../config/constants');
const PermissionService = require('./permission.service'); // ✅ ADD THIS

/**
 * Category Service
 */
class CategoryService {
  /**
   * Create new category
   */
  static async createCategory(userId, categoryData, userRole = null) {
    const { contestId, name, description, order } = categoryData;

    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!contest) {
        throw new Error('Contest not found');
      }

      const category = await prisma.category.create({
        data: {
          contestId,
          userId,
          name,
          description,
          order: order || 0,
        },
        include: {
          contest: {
            select: {
              id: true,
              title: true,
            },
          },
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
      });

      return category;
    }

    // Check if contest belongs to user or user's host
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [{ userId }, { host: { userId } }],
      },
    });

    if (contest) {
      const category = await prisma.category.create({
        data: {
          contestId,
          userId,
          name,
          description,
          order: order || 0,
        },
        include: {
          contest: {
            select: {
              id: true,
              title: true,
            },
          },
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
      });

      return category;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      contestId,
      'create'
    );

    if (!hasPermission) {
      throw new Error('Contest not found or you do not have access');
    }

    const category = await prisma.category.create({
      data: {
        contestId,
        userId,
        name,
        description,
        order: order || 0,
      },
      include: {
        contest: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: {
            contestants: true,
            votes: true,
          },
        },
      },
    });

    return category;
  }

  /**
   * Get categories for a contest
   */
  static async getContestCategories(contestId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
      });

      if (!contest) {
        throw new Error('Contest not found');
      }

      const categories = await prisma.category.findMany({
        where: { contestId },
        include: {
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
        orderBy: { order: 'asc' },
      });

      return categories;
    }

    // Check if contest belongs to user or user's host
    const contest = await prisma.contest.findFirst({
      where: {
        id: contestId,
        OR: [{ userId }, { host: { userId } }],
      },
    });

    if (contest) {
      const categories = await prisma.category.findMany({
        where: { contestId },
        include: {
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
        orderBy: { order: 'asc' },
      });

      return categories;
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

    const categories = await prisma.category.findMany({
      where: { contestId },
      include: {
        _count: {
          select: {
            contestants: true,
            votes: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    return categories;
  }

  /**
   * Get category by ID
   */
  static async getCategoryById(categoryId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        include: {
          contest: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
          contestants: {
            select: {
              id: true,
              name: true,
              photo: true,
              bio: true,
              voteCount: true,
              order: true,
              createdAt: true,
            },
            orderBy: { order: 'asc' },
          },
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
      });

      if (!category) {
        throw new Error('Category not found');
      }

      return category;
    }

    // Check ownership
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
      include: {
        contest: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
        contestants: {
          select: {
            id: true,
            name: true,
            photo: true,
            bio: true,
            voteCount: true,
            order: true,
            createdAt: true,
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            contestants: true,
            votes: true,
          },
        },
      },
    });

    if (category) {
      return category;
    }

    // ✅ NEW: Check delegated permission
    // First get the category to find its contest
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

    // Also check contest-level permission
    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingCategory.contestId,
      'view'
    );

    if (!hasPermission && !hasContestPermission) {
      throw new Error('Category not found or you do not have access');
    }

    const fullCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        contest: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
        contestants: {
          select: {
            id: true,
            name: true,
            photo: true,
            bio: true,
            voteCount: true,
            order: true,
            createdAt: true,
          },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            contestants: true,
            votes: true,
          },
        },
      },
    });

    return fullCategory;
  }

  /**
   * Update category
   */
  static async updateCategory(categoryId, userId, updateData, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const existingCategory = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!existingCategory) {
        throw new Error('Category not found');
      }

      const updatedCategory = await prisma.category.update({
        where: { id: categoryId },
        data: updateData,
        include: {
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
      });

      return updatedCategory;
    }

    // Check ownership
    const existingCategory = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (existingCategory) {
      const updatedCategory = await prisma.category.update({
        where: { id: categoryId },
        data: updateData,
        include: {
          _count: {
            select: {
              contestants: true,
              votes: true,
            },
          },
        },
      });

      return updatedCategory;
    }

    // ✅ NEW: Check delegated permission
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { contestId: true },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      categoryId,
      'edit'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      category.contestId,
      'edit'
    );

    if (!hasPermission && !hasContestPermission) {
      throw new Error('Category not found or you do not have access');
    }

    const updatedCategory = await prisma.category.update({
      where: { id: categoryId },
      data: updateData,
      include: {
        _count: {
          select: {
            contestants: true,
            votes: true,
          },
        },
      },
    });

    return updatedCategory;
  }

  /**
   * Delete category
   */
  static async deleteCategory(categoryId, userId, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        include: {
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      if (!category) {
        throw new Error('Category not found');
      }

      // if (category._count.votes > 0) {
      //   throw new Error('Cannot delete category with existing votes');
      // }

      await prisma.category.delete({
        where: { id: categoryId },
      });

      return { message: 'Category deleted successfully' };
    }

    // Check ownership
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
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

    if (category) {
      if (category._count.votes > 0) {
        throw new Error('Cannot delete category with existing votes');
      }

      await prisma.category.delete({
        where: { id: categoryId },
      });

      return { message: 'Category deleted successfully' };
    }

    // ✅ NEW: Check delegated permission
    const existingCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
      },
      select: {
        contestId: true,
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    if (!existingCategory) {
      throw new Error('Category not found');
    }

    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CATEGORY,
      categoryId,
      'delete'
    );

    const hasContestPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.CONTEST,
      existingCategory.contestId,
      'delete'
    );

    if (!hasPermission && !hasContestPermission) {
      throw new Error('Category not found or you do not have access');
    }

    const fullCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
      },
    });

    if (fullCategory._count.votes > 0) {
      throw new Error('Cannot delete category with existing votes');
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });

    return { message: 'Category deleted successfully' };
  }

  /**
   * Reorder categories
   */
  static async reorderCategories(userId, orderedIds, userRole = null) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const categories = await prisma.category.findMany({
        where: {
          id: { in: orderedIds },
        },
      });

      if (categories.length !== orderedIds.length) {
        throw new Error('Some categories not found');
      }

      const updatePromises = orderedIds.map((categoryId, index) =>
        prisma.category.update({
          where: { id: categoryId },
          data: { order: index },
        })
      );

      await Promise.all(updatePromises);

      return { message: 'Categories reordered successfully' };
    }

    // Verify all categories belong to user
    const categories = await prisma.category.findMany({
      where: {
        id: { in: orderedIds },
        userId,
      },
    });

    if (categories.length === orderedIds.length) {
      const updatePromises = orderedIds.map((categoryId, index) =>
        prisma.category.update({
          where: { id: categoryId },
          data: { order: index },
        })
      );

      await Promise.all(updatePromises);

      return { message: 'Categories reordered successfully' };
    }

    // ✅ NEW: Check delegated permissions for all categories
    const allCategories = await prisma.category.findMany({
      where: {
        id: { in: orderedIds },
      },
      select: {
        id: true,
        contestId: true,
      },
    });

    if (allCategories.length !== orderedIds.length) {
      throw new Error('Some categories not found');
    }

    // Check if user has permission for all categories
    for (const category of allCategories) {
      const hasPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.CATEGORY,
        category.id,
        'edit'
      );

      const hasContestPermission = await PermissionService.hasPermission(
        userId,
        RESOURCE_TYPES.CONTEST,
        category.contestId,
        'edit'
      );

      if (!hasPermission && !hasContestPermission) {
        throw new Error('Some categories not found or you do not have access');
      }
    }

    const updatePromises = orderedIds.map((categoryId, index) =>
      prisma.category.update({
        where: { id: categoryId },
        data: { order: index },
      })
    );

    await Promise.all(updatePromises);

    return { message: 'Categories reordered successfully' };
  }
}

module.exports = CategoryService;