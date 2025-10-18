const prisma = require('../config/database');
const { deleteFile } = require('../middlewares/upload.middleware');

/**
 * Contestant Service
 */
class ContestantService {
  /**
   * Create new contestant
   * @param {String} userId - Owner user ID
   * @param {Object} contestantData - Contestant data
   * @param {String} photoFile - Photo file path (optional)
   * @returns {Object} - Created contestant
   */
  static async createContestant(userId, contestantData, photoFile = null) {
    const { categoryId, name, bio, order } = contestantData;

    // Verify category belongs to user
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!category) {
      throw new Error('Category not found or you do not have access');
    }

    const parsedOrder = Number(order) || 0;

    // Create contestant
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
   * @param {String} categoryId - Category ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Array} - Contestants list
   */
  static async getCategoryContestants(categoryId, userId) {
    // Verify category belongs to user
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!category) {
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
   * @param {String} contestantId - Contestant ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Contestant details
   */
  static async getContestantById(contestantId, userId) {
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

    if (!contestant) {
      throw new Error('Contestant not found or you do not have access');
    }

    return contestant;
  }

  /**
   * Update contestant
   * @param {String} contestantId - Contestant ID
   * @param {String} userId - User ID (for ownership check)
   * @param {Object} updateData - Data to update
   * @param {String} photoFile - New photo file path (optional)
   * @returns {Object} - Updated contestant
   */
  static async updateContestant(contestantId, userId, updateData, photoFile = null) {
    // Check if contestant exists and user owns it
    const existingContestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        userId,
      },
    });

    if (!existingContestant) {
      throw new Error('Contestant not found or you do not have access');
    }

    // If new photo is uploaded, delete old photo
    if (photoFile && existingContestant.photo) {
      deleteFile(existingContestant.photo);
    }

    // Update contestant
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
   * @param {String} contestantId - Contestant ID
   * @param {String} userId - User ID (for ownership check)
   */
  static async deleteContestant(contestantId, userId) {
    // Check if contestant exists and user owns it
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

    if (!contestant) {
      throw new Error('Contestant not found or you do not have access');
    }

    // Check if contestant has votes
    if (contestant._count.votes > 0) {
      throw new Error('Cannot delete contestant with existing votes');
    }

    // Delete photo file if exists
    if (contestant.photo) {
      deleteFile(contestant.photo);
    }

    // Delete contestant
    await prisma.contestant.delete({
      where: { id: contestantId },
    });

    return { message: 'Contestant deleted successfully' };
  }

  /**
   * Reorder contestants
   * @param {String} userId - User ID
   * @param {Array} orderedIds - Array of contestant IDs in new order
   */
  static async reorderContestants(userId, orderedIds) {
    // Verify all contestants belong to user
    const contestants = await prisma.contestant.findMany({
      where: {
        id: { in: orderedIds },
        userId,
      },
    });

    if (contestants.length !== orderedIds.length) {
      throw new Error('Some contestants not found or you do not have access');
    }

    // Update order for each contestant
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
   * @param {String} contestantId - Contestant ID
   * @param {String} userId - User ID (for ownership check)
   * @returns {Object} - Contestant statistics
   */
  static async getContestantStats(contestantId, userId) {
    const contestant = await prisma.contestant.findFirst({
      where: {
        id: contestantId,
        userId,
      },
    });

    if (!contestant) {
      throw new Error('Contestant not found or you do not have access');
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