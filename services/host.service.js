const prisma = require('../config/database');
const { DEFAULT_PAGE_SIZE, ROLES, RESOURCE_TYPES } = require('../config/constants');
const { deleteFile } = require('../middlewares/upload.middleware');
const PermissionService = require('./permission.service'); // ✅ ADD THIS

class HostService {
  static async createHost(userId, hostData, logoFile = null) {
    const { name, email, phone, description } = hostData;

    const host = await prisma.host.create({
      data: {
        userId,
        name,
        email,
        phone,
        description,
        logo: logoFile,
        isActive: true,
      },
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

    return host;
  }

  // ✅ ALREADY GOOD - filters by userId
  static async getUserHosts(userId, filters = {}) {
    const { page = 1, pageSize = DEFAULT_PAGE_SIZE, isActive } = filters;
    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = { userId };

    if (isActive !== undefined) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    const [hosts, total] = await Promise.all([
      prisma.host.findMany({
        where,
        include: {
          _count: {
            select: { contests: true },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.host.count({ where }),
    ]);

    return {
      hosts,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  // ✅ MODIFY: Add permission check
  static async getHostById(hostId, userId, userRole) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          contests: {
            select: {
              id: true,
              title: true,
              status: true,
              startDate: true,
              endDate: true,
              votePrice: true,
              createdAt: true,
              _count: {
                select: {
                  categories: true,
                  votes: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: { contests: true },
          },
        },
      });

      if (!host) {
        throw new Error('Host not found');
      }

      return host;
    }

    // Check if user owns the host
    const ownedHost = await prisma.host.findFirst({
      where: {
        id: hostId,
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        contests: {
          select: {
            id: true,
            title: true,
            status: true,
            startDate: true,
            endDate: true,
            votePrice: true,
            createdAt: true,
            _count: {
              select: {
                categories: true,
                votes: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { contests: true },
        },
      },
    });

    if (ownedHost) {
      return ownedHost;
    }

    // ✅ NEW: Check if user has delegated permission (for Sub-Admins)
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.HOST,
      hostId,
      'view'
    );

    if (!hasPermission) {
      throw new Error('Host not found or you do not have access');
    }

    // User has permission, fetch the host
    const host = await prisma.host.findUnique({
      where: { id: hostId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        contests: {
          select: {
            id: true,
            title: true,
            status: true,
            startDate: true,
            endDate: true,
            votePrice: true,
            createdAt: true,
            _count: {
              select: {
                categories: true,
                votes: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { contests: true },
        },
      },
    });

    if (!host) {
      throw new Error('Host not found');
    }

    return host;
  }

  // ✅ MODIFY: Add permission check
  static async updateHost(hostId, userId, updateData, logoFile = null, userRole) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const existingHost = await prisma.host.findUnique({
        where: { id: hostId },
      });

      if (!existingHost) {
        throw new Error('Host not found');
      }

      if (logoFile && existingHost.logo) {
        deleteFile(existingHost.logo);
      }

      const updatedHost = await prisma.host.update({
        where: { id: hostId },
        data: {
          ...updateData,
          ...(logoFile && { logo: logoFile }),
        },
        include: {
          _count: {
            select: { contests: true },
          },
        },
      });

      return updatedHost;
    }

    // Check ownership first
    const ownedHost = await prisma.host.findFirst({
      where: {
        id: hostId,
        userId,
      },
    });

    if (ownedHost) {
      if (logoFile && ownedHost.logo) {
        deleteFile(ownedHost.logo);
      }

      const updatedHost = await prisma.host.update({
        where: { id: hostId },
        data: {
          ...updateData,
          ...(logoFile && { logo: logoFile }),
        },
        include: {
          _count: {
            select: { contests: true },
          },
        },
      });

      return updatedHost;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.HOST,
      hostId,
      'edit'
    );

    if (!hasPermission) {
      throw new Error('Host not found or you do not have access');
    }

    const existingHost = await prisma.host.findUnique({
      where: { id: hostId },
    });

    if (logoFile && existingHost.logo) {
      deleteFile(existingHost.logo);
    }

    const updatedHost = await prisma.host.update({
      where: { id: hostId },
      data: {
        ...updateData,
        ...(logoFile && { logo: logoFile }),
      },
      include: {
        _count: {
          select: { contests: true },
        },
      },
    });

    return updatedHost;
  }

  // ✅ MODIFY: Add permission check
  static async deleteHost(hostId, userId, userRole) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          _count: {
            select: { contests: true },
          },
        },
      });

      if (!host) {
        throw new Error('Host not found');
      }

      // if (host._count.contests > 0) {
      //   throw new Error('Cannot delete host with existing contests. Delete contests first.');
      // }

      if (host.logo) {
        deleteFile(host.logo);
      }

      await prisma.host.delete({
        where: { id: hostId },
      });

      return { message: 'Host deleted successfully' };
    }

    // Check ownership
    const ownedHost = await prisma.host.findFirst({
      where: {
        id: hostId,
        userId,
      },
      include: {
        _count: {
          select: { contests: true },
        },
      },
    });

    if (ownedHost) {
      if (ownedHost._count.contests > 0) {
        throw new Error('Cannot delete host with existing contests. Delete contests first.');
      }

      if (ownedHost.logo) {
        deleteFile(ownedHost.logo);
      }

      await prisma.host.delete({
        where: { id: hostId },
      });

      return { message: 'Host deleted successfully' };
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.HOST,
      hostId,
      'delete'
    );

    if (!hasPermission) {
      throw new Error('Host not found or you do not have access');
    }

    const host = await prisma.host.findUnique({
      where: { id: hostId },
      include: {
        _count: {
          select: { contests: true },
        },
      },
    });

    if (host._count.contests > 0) {
      throw new Error('Cannot delete host with existing contests. Delete contests first.');
    }

    if (host.logo) {
      deleteFile(host.logo);
    }

    await prisma.host.delete({
      where: { id: hostId },
    });

    return { message: 'Host deleted successfully' };
  }

  // ✅ MODIFY: Add permission check
  static async toggleHostStatus(hostId, userId, userRole) {
    // Super Admin - no restrictions
    if (userRole === ROLES.SUPER_ADMIN) {
      const host = await prisma.host.findUnique({
        where: { id: hostId },
      });

      if (!host) {
        throw new Error('Host not found');
      }

      const updatedHost = await prisma.host.update({
        where: { id: hostId },
        data: {
          isActive: !host.isActive,
        },
      });

      return updatedHost;
    }

    // Check ownership
    const ownedHost = await prisma.host.findFirst({
      where: {
        id: hostId,
        userId,
      },
    });

    if (ownedHost) {
      const updatedHost = await prisma.host.update({
        where: { id: hostId },
        data: {
          isActive: !ownedHost.isActive,
        },
      });

      return updatedHost;
    }

    // ✅ NEW: Check delegated permission
    const hasPermission = await PermissionService.hasPermission(
      userId,
      RESOURCE_TYPES.HOST,
      hostId,
      'edit'
    );

    if (!hasPermission) {
      throw new Error('Host not found or you do not have access');
    }

    const host = await prisma.host.findUnique({
      where: { id: hostId },
    });

    const updatedHost = await prisma.host.update({
      where: { id: hostId },
      data: {
        isActive: !host.isActive,
      },
    });

    return updatedHost;
  }

  // ✅ ALREADY GOOD - Super Admin only route
  static async getAllHosts(filters = {}) {
    const { page = 1, pageSize = DEFAULT_PAGE_SIZE, isActive, search } = filters;
    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = {};

    if (isActive !== undefined) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [hosts, total] = await Promise.all([
      prisma.host.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: { contests: true },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.host.count({ where }),
    ]);

    return {
      hosts,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  // ✅ NEW: Transfer host ownership (Super Admin only)
  static async transferHostOwnership(hostId, newOwnerId, transferredBy) {
    // Verify the host exists
    const host = await prisma.host.findUnique({
      where: { id: hostId },
      include: {
        contests: true,
      },
    });

    if (!host) {
      throw new Error('Host not found');
    }

    // Verify new owner exists
    const newOwner = await prisma.user.findUnique({
      where: { id: newOwnerId },
    });

    if (!newOwner) {
      throw new Error('New owner not found');
    }

    if (newOwner.role !== ROLES.COMPANY_ADMIN) {
      throw new Error('New owner must be a Company Admin');
    }

    // Transfer host and all contests under it
    await prisma.$transaction(async (tx) => {
      // Update host ownership
      await tx.host.update({
        where: { id: hostId },
        data: { userId: newOwnerId },
      });

      // Update all contests under this host
      await tx.contest.updateMany({
        where: { hostId: hostId },
        data: { userId: newOwnerId },
      });

      // Update all categories under contests of this host
      const contestIds = host.contests.map((c) => c.id);
      await tx.category.updateMany({
        where: { contestId: { in: contestIds } },
        data: { userId: newOwnerId },
      });

      // Update all contestants
      await tx.contestant.updateMany({
        where: {
          category: {
            contestId: { in: contestIds },
          },
        },
        data: { userId: newOwnerId },
      });
    });

    return { message: 'Host ownership transferred successfully' };
  }
}

module.exports = HostService;