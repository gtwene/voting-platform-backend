// const prisma = require('../config/database');
// const { APPROVAL_STATUS, DEFAULT_PAGE_SIZE } = require('../config/constants');

// /**
//  * User Service
//  */
// class UserService {
//   /**
//    * Get all users (Super Admin only)
//    * @param {Object} filters - Filter options
//    * @returns {Object} - Users list with pagination
//    */
//   static async getAllUsers(filters = {}) {
//     const {
//       page = 1,
//       pageSize = DEFAULT_PAGE_SIZE,
//       role,
//       approvalStatus,
//       search,
//     } = filters;

//     const skip = (page - 1) * pageSize;
//     const take = parseInt(pageSize);

//     // Build where clause
//     const where = {};

//     if (role) {
//       where.role = role;
//     }

//     if (approvalStatus) {
//       where.approvalStatus = approvalStatus;
//     }

//     if (search) {
//       where.OR = [
//         { email: { contains: search } },
//         { firstName: { contains: search } },
//         { lastName: { contains: search } },
//         { phone: { contains: search } },
//       ];
//     }

//     // Get users and total count
//     const [users, total] = await Promise.all([
//       prisma.user.findMany({
//         where,
//         select: {
//           id: true,
//           email: true,
//           firstName: true,
//           lastName: true,
//           phone: true,
//           role: true,
//           isVerified: true,
//           isApproved: true,
//           approvalStatus: true,
//           rejectionReason: true,
//           approvedBy: true,
//           approvedAt: true,
//           createdAt: true,
//           _count: {
//             select: {
//               hosts: true,
//               votes: true,
//             },
//           },
//         },
//         skip,
//         take,
//         orderBy: { createdAt: 'desc' },
//       }),
//       prisma.user.count({ where }),
//     ]);

//     return {
//       users,
//       pagination: {
//         page: parseInt(page),
//         pageSize: take,
//         total,
//         totalPages: Math.ceil(total / take),
//       },
//     };
//   }

//   /**
//    * Get user by ID
//    * @param {String} userId - User ID
//    * @returns {Object} - User details
//    */
//   static async getUserById(userId) {
//     const user = await prisma.user.findUnique({
//       where: { id: userId },
//       select: {
//         id: true,
//         email: true,
//         firstName: true,
//         lastName: true,
//         phone: true,
//         idNumber: true,
//         role: true,
//         isVerified: true,
//         isApproved: true,
//         approvalStatus: true,
//         rejectionReason: true,
//         approvedBy: true,
//         approvedAt: true,
//         createdAt: true,
//         updatedAt: true,
//         hosts: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//             phone: true,
//             logo: true,
//             description: true,
//             isActive: true,
//             createdAt: true,
//             _count: {
//               select: {
//                 contests: true,
//               },
//             },
//           },
//         },
//         _count: {
//           select: {
//             votes: true,
//             payments: true,
//           },
//         },
//       },
//     });

//     if (!user) {
//       throw new Error('User not found');
//     }

//     return user;
//   }

//   /**
//    * Approve user registration
//    * @param {String} userId - User ID to approve
//    * @param {String} approvedBy - Super Admin ID
//    * @returns {Object} - Updated user
//    */
//   static async approveUser(userId, approvedBy) {
//     const user = await prisma.user.findUnique({
//       where: { id: userId },
//     });

//     if (!user) {
//       throw new Error('User not found');
//     }

//     if (user.isApproved) {
//       throw new Error('User is already approved');
//     }

//     const updatedUser = await prisma.user.update({
//       where: { id: userId },
//       data: {
//         isApproved: true,
//         approvalStatus: APPROVAL_STATUS.APPROVED,
//         approvedBy,
//         approvedAt: new Date(),
//         rejectionReason: null,
//       },
//       select: {
//         id: true,
//         email: true,
//         firstName: true,
//         lastName: true,
//         role: true,
//         isApproved: true,
//         approvalStatus: true,
//         approvedBy: true,
//         approvedAt: true,
//       },
//     });

//     return updatedUser;
//   }

//   /**
//    * Reject user registration
//    * @param {String} userId - User ID to reject
//    * @param {String} reason - Rejection reason
//    * @returns {Object} - Updated user
//    */
//   static async rejectUser(userId, reason) {
//     const user = await prisma.user.findUnique({
//       where: { id: userId },
//     });

//     if (!user) {
//       throw new Error('User not found');
//     }

//     if (user.approvalStatus === APPROVAL_STATUS.REJECTED) {
//       throw new Error('User is already rejected');
//     }

//     const updatedUser = await prisma.user.update({
//       where: { id: userId },
//       data: {
//         isApproved: false,
//         approvalStatus: APPROVAL_STATUS.REJECTED,
//         rejectionReason: reason,
//         approvedBy: null,
//         approvedAt: null,
//       },
//       select: {
//         id: true,
//         email: true,
//         firstName: true,
//         lastName: true,
//         role: true,
//         isApproved: true,
//         approvalStatus: true,
//         rejectionReason: true,
//       },
//     });

//     return updatedUser;
//   }

//   /**
//    * Delete user (Super Admin only)
//    * @param {String} userId - User ID to delete
//    */
//   static async deleteUser(userId) {
//     const user = await prisma.user.findUnique({
//       where: { id: userId },
//     });

//     if (!user) {
//       throw new Error('User not found');
//     }

//     if (user.role === 'SUPER_ADMIN') {
//       throw new Error('Cannot delete Super Admin user');
//     }

//     await prisma.user.delete({
//       where: { id: userId },
//     });

//     return { message: 'User deleted successfully' };
//   }

//   /**
//    * Get pending approvals count
//    * @returns {Number} - Count of pending users
//    */
//   static async getPendingApprovalsCount() {
//     const count = await prisma.user.count({
//       where: {
//         approvalStatus: APPROVAL_STATUS.PENDING,
//       },
//     });

//     return count;
//   }
// }

// module.exports = UserService;



const prisma = require('../config/database');
const { APPROVAL_STATUS, DEFAULT_PAGE_SIZE } = require('../config/constants');
const smsService = require('./sms.service');

/**
 * User Service
 */
class UserService {
  /**
   * Get all users (Super Admin only)
   * @param {Object} filters - Filter options
   * @returns {Object} - Users list with pagination
   */
  static async getAllUsers(filters = {}) {
    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      role,
      approvalStatus,
      search,
    } = filters;

    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    // Build where clause
    const where = {};

    if (role) {
      where.role = role;
    }

    if (approvalStatus) {
      where.approvalStatus = approvalStatus;
    }

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    // Get users and total count
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isVerified: true,
          isApproved: true,
          approvalStatus: true,
          rejectionReason: true,
          approvedBy: true,
          approvedAt: true,
          createdAt: true,
          _count: {
            select: {
              hosts: true,
              votes: true,
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /**
   * Get user by ID
   * @param {String} userId - User ID
   * @returns {Object} - User details
   */
  static async getUserById(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        idNumber: true,
        role: true,
        isVerified: true,
        isApproved: true,
        approvalStatus: true,
        rejectionReason: true,
        approvedBy: true,
        approvedAt: true,
        createdAt: true,
        updatedAt: true,
        hosts: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            logo: true,
            description: true,
            isActive: true,
            createdAt: true,
            _count: {
              select: {
                contests: true,
              },
            },
          },
        },
        _count: {
          select: {
            votes: true,
            payments: true,
          },
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  /**
   * Approve user registration
   * @param {String} userId - User ID to approve
   * @param {String} approvedBy - Super Admin ID
   * @returns {Object} - Updated user
   */
  static async approveUser(userId, approvedBy) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        hosts: {
          select: {
            name: true,
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.isApproved) {
      throw new Error('User is already approved');
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        isApproved: true,
        approvalStatus: APPROVAL_STATUS.APPROVED,
        approvedBy,
        approvedAt: new Date(),
        rejectionReason: null,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isApproved: true,
        approvalStatus: true,
        approvedBy: true,
        approvedAt: true,
      },
    });

    // Send approval SMS notification
    try {
      const userName = `${user.firstName} ${user.lastName}`;
      const companyName = user.hosts?.[0]?.name || 'eBallot Box';
      const formattedPhone = smsService.formatPhoneNumber(user.phone);
      
      if (formattedPhone) {
        await smsService.sendApprovalSMS(
          formattedPhone,
          userName,
          companyName
        );
        console.log(`Approval SMS sent to ${userName} at ${formattedPhone}`);
      }
    } catch (smsError) {
      console.error('Failed to send approval SMS:', smsError.message);
      // Don't throw error - SMS failure shouldn't block approval
    }

    return updatedUser;
  }

  /**
   * Reject user registration
   * @param {String} userId - User ID to reject
   * @param {String} reason - Rejection reason
   * @returns {Object} - Updated user
   */
  static async rejectUser(userId, reason) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        hosts: {
          select: {
            name: true,
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.approvalStatus === APPROVAL_STATUS.REJECTED) {
      throw new Error('User is already rejected');
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        isApproved: false,
        approvalStatus: APPROVAL_STATUS.REJECTED,
        rejectionReason: reason,
        approvedBy: null,
        approvedAt: null,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isApproved: true,
        approvalStatus: true,
        rejectionReason: true,
      },
    });

    // Send rejection SMS notification
    try {
      const userName = `${user.firstName} ${user.lastName}`;
      const companyName = user.hosts?.[0]?.name || 'eBallot Box';
      const formattedPhone = smsService.formatPhoneNumber(user.phone);
      
      if (formattedPhone) {
        await smsService.sendRejectionSMS(
          formattedPhone,
          userName,
          companyName,
          reason
        );
        console.log(`Rejection SMS sent to ${userName} at ${formattedPhone}`);
      }
    } catch (smsError) {
      console.error('Failed to send rejection SMS:', smsError.message);
      // Don't throw error - SMS failure shouldn't block rejection
    }

    return updatedUser;
  }

  /**
   * Delete user (Super Admin only)
   * @param {String} userId - User ID to delete
   */
  static async deleteUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.role === 'SUPER_ADMIN') {
      throw new Error('Cannot delete Super Admin user');
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return { message: 'User deleted successfully' };
  }

  /**
   * Get pending approvals count
   * @returns {Number} - Count of pending users
   */
  static async getPendingApprovalsCount() {
    const count = await prisma.user.count({
      where: {
        approvalStatus: APPROVAL_STATUS.PENDING,
      },
    });

    return count;
  }

  /**
   * Notify super admin about new registration
   * @param {Object} userData - User data
   * @param {String} companyName - Company name
   */
  static async notifySuperAdminNewRegistration(userData, companyName) {
    try {
      // Get all super admin phone numbers
      const superAdmins = await prisma.user.findMany({
        where: {
          role: 'SUPER_ADMIN',
          isApproved: true,
        },
        select: {
          phone: true,
        },
      });

      const adminPhones = superAdmins
        .map(admin => smsService.formatPhoneNumber(admin.phone))
        .filter(phone => phone !== null);

      if (adminPhones.length > 0) {
        const userName = `${userData.firstName} ${userData.lastName}`;
        
        await smsService.sendAdminNewRegistrationNotification(
          adminPhones,
          companyName,
          userName,
          userData.email,
          userData.role
        );
        
        console.log(`New registration notification sent to ${adminPhones.length} super admins`);
      }
    } catch (smsError) {
      console.error('Failed to notify super admins:', smsError.message);
      // Don't throw error - SMS failure shouldn't block registration
    }
  }
}

module.exports = UserService;