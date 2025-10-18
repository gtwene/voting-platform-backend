const prisma = require('../config/database');
const { DEFAULT_PAGE_SIZE, ROLES } = require('../config/constants');
const { deleteFile } = require('../middlewares/upload.middleware');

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

  // MODIFY: Add userRole parameter for Super Admin bypass
  static async getHostById(hostId, userId, userRole) {
    // Build where clause based on role
    const where = { id: hostId };
    
    // Only add userId filter for non-Super Admins
    if (userRole !== ROLES.SUPER_ADMIN) {
      where.userId = userId;
    }

    const host = await prisma.host.findFirst({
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
      throw new Error('Host not found or you do not have access');
    }

    return host;
  }

  // MODIFY: Add userRole parameter
  static async updateHost(hostId, userId, updateData, logoFile = null, userRole) {
    // Build where clause based on role
    const where = { id: hostId };
    if (userRole !== ROLES.SUPER_ADMIN) {
      where.userId = userId;
    }

    const existingHost = await prisma.host.findFirst({ where });

    if (!existingHost) {
      throw new Error('Host not found or you do not have access');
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

  // MODIFY: Add userRole parameter
  static async deleteHost(hostId, userId, userRole) {
    const where = { id: hostId };
    if (userRole !== ROLES.SUPER_ADMIN) {
      where.userId = userId;
    }

    const host = await prisma.host.findFirst({
      where,
      include: {
        _count: {
          select: { contests: true },
        },
      },
    });

    if (!host) {
      throw new Error('Host not found or you do not have access');
    }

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

  // MODIFY: Add userRole parameter
  static async toggleHostStatus(hostId, userId, userRole) {
    const where = { id: hostId };
    if (userRole !== ROLES.SUPER_ADMIN) {
      where.userId = userId;
    }

    const host = await prisma.host.findFirst({ where });

    if (!host) {
      throw new Error('Host not found or you do not have access');
    }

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
}

module.exports = HostService;
