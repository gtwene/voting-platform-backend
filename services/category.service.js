const prisma = require('../config/database');

/**
 * Category Service
 */
class CategoryService {
  /**
   * Create new category
   * @param {String} userId - Owner user ID
   * @param {Object} categoryData - Category data
   * @returns {Object} - Created category
   */
  static async createCategory(userId, categoryData) {
    const { contestId, name, description, order } = categoryData;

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

    // Create category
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
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Array} - Categories list
   */
  static async getContestCategories(contestId, userId) {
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
   * @param {String} categoryId - Category ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Category details
   */
  static async getCategoryById(categoryId, userId) {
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

    if (!category) {
      throw new Error('Category not found or you do not have access');
    }

    return category;
  }

  /**
   * Update category
   * @param {String} categoryId - Category ID
   * @param {String} userId - User ID (for ownership check)
   * @param {Object} updateData - Data to update
   * @returns {Object} - Updated category
   */
  static async updateCategory(categoryId, userId, updateData) {
    // Check if category exists and user owns it
    const existingCategory = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!existingCategory) {
      throw new Error('Category not found or you do not have access');
    }

    // Update category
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
   * @param {String} categoryId - Category ID
   * @param {String} userId - User ID (for ownership check)
   */
  static async deleteCategory(categoryId, userId) {
    // Check if category exists and user owns it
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

    if (!category) {
      throw new Error('Category not found or you do not have access');
    }

    // Check if category has votes
    if (category._count.votes > 0) {
      throw new Error('Cannot delete category with existing votes');
    }

    // Delete category (contestants will cascade)
    await prisma.category.delete({
      where: { id: categoryId },
    });

    return { message: 'Category deleted successfully' };
  }

  /**
   * Reorder categories
   * @param {String} userId - User ID
   * @param {Array} orderedIds - Array of category IDs in new order
   */
  static async reorderCategories(userId, orderedIds) {
    // Verify all categories belong to user
    const categories = await prisma.category.findMany({
      where: {
        id: { in: orderedIds },
        userId,
      },
    });

    if (categories.length !== orderedIds.length) {
      throw new Error('Some categories not found or you do not have access');
    }

    // Update order for each category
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