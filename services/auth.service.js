const prisma = require('../config/database');
const PasswordUtil = require('../utils/password.util');
const JWTUtil = require('../utils/jwt.util');
const { ROLES, APPROVAL_STATUS } = require('../config/constants');
const smsService = require('./sms.service');

/**
 * Authentication Service
 */
class AuthService {
  /**
   * Register new user with first host
   * @param {Object} userData - User registration data
   * @returns {Object} - Created user and token
   */
  static async register(userData) {
    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      idNumber,
      hostName,
      hostEmail,
      hostPhone,
      hostDescription,
    } = userData;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          ...(phone ? [{ phone }] : []),
          ...(idNumber ? [{ idNumber }] : []),
        ],
      },
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new Error('Email already registered');
      }
      if (existingUser.phone === phone) {
        throw new Error('Phone number already registered');
      }
      if (existingUser.idNumber === idNumber) {
        throw new Error('ID number already registered');
      }
    }

    // Validate password strength
    const passwordValidation = PasswordUtil.validateStrength(password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.errors.join(', '));
    }

    // Hash password
    const hashedPassword = await PasswordUtil.hash(password);

    // Create user with first host in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          idNumber,
          role: ROLES.COMPANY_ADMIN,
          isVerified: false,
          isApproved: false,
          approvalStatus: APPROVAL_STATUS.PENDING,
        },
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
          createdAt: true,
        },
      });

      // Create first host for the user
      const host = await tx.host.create({
        data: {
          userId: user.id,
          name: hostName,
          email: hostEmail,
          phone: hostPhone,
          description: hostDescription,
          isActive: true,
        },
      });

      return { user, host };
    });

    // Send SMS notifications after successful registration
    try {
      const userName = `${firstName} ${lastName}`;
      const formattedUserPhone = smsService.formatPhoneNumber(phone);
      
      // 1. Send pending registration SMS to the user
      if (formattedUserPhone) {
        await smsService.sendPendingRegistrationSMS(
          formattedUserPhone,
          userName,
          hostName
        );
        console.log(`Pending registration SMS sent to ${userName} at ${formattedUserPhone}`);
      }

      // 2. Send company registration SMS to organization contact
      const formattedHostPhone = smsService.formatPhoneNumber(hostPhone);
      if (formattedHostPhone && formattedHostPhone !== formattedUserPhone) {
        await smsService.sendCompanyRegistrationSMS(
          formattedHostPhone,
          hostName,
          userName
        );
        console.log(`Company registration SMS sent to ${hostName} at ${formattedHostPhone}`);
      }

      // 3. Notify all super admins about the new registration
      const superAdmins = await prisma.user.findMany({
        where: {
          role: ROLES.SUPER_ADMIN,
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
        await smsService.sendAdminNewRegistrationNotification(
          adminPhones,
          hostName,
          userName,
          email,
          result.user.role
        );
        console.log(`New registration notification sent to ${adminPhones.length} super admins`);
      }
    } catch (smsError) {
      console.error('Failed to send registration SMS notifications:', smsError.message);
      // Don't throw error - SMS failure shouldn't block registration
    }

    // Generate token
    const token = JWTUtil.generateAccessToken(result.user);

    return {
      user: result.user,
      host: result.host,
      token,
    };
  }

  /**
   * Login user
   * @param {String} email - User email
   * @param {String} password - User password
   * @returns {Object} - User and token
   */
  static async login(email, password) {
    // Find user by email with their hosts
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        hosts: {
          select: {
            name: true,
          },
          where: {
            isActive: true,
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check password
    const isPasswordValid = await PasswordUtil.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Check if user is approved (except SUPER_ADMIN)
    if (user.role !== ROLES.SUPER_ADMIN && !user.isApproved) {
      throw new Error('Your account is pending approval. Please wait for admin approval.');
    }

    const userName = `${user.firstName} ${user.lastName}`;
    const companyName = user.hosts?.[0]?.name || '';
    const loginTime = new Date().toLocaleString('en-US', {
      timeZone: 'Africa/Accra',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    // Send SMS notifications asynchronously (non-blocking)
    Promise.all([
      // 1. Send login notification SMS to the user (optional - for security)
      (async () => {
        try {
          const formattedPhone = smsService.formatPhoneNumber(user.phone);
          if (formattedPhone) {
            const message = `Security Alert: Login detected\n\nHello ${userName}, your eBallot Box account was accessed on ${loginTime}.\n\nIf this wasn't you, please change your password immediately.\n\neBallot Box Team`;
            
            await smsService.sendSMS(formattedPhone, message);
            console.log(`Login notification SMS sent to ${userName}`);
          }
        } catch (smsError) {
          console.error('Failed to send user login notification SMS:', smsError.message);
        }
      })(),

      // 2. Notify all super admins about the login
      (async () => {
        try {
          const superAdmins = await prisma.user.findMany({
            where: {
              role: ROLES.SUPER_ADMIN,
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
            await smsService.sendAdminLoginNotification(
              adminPhones,
              userName,
              user.email,
              user.role,
              companyName,
              loginTime
            );
            console.log(`Login notification sent to ${adminPhones.length} super admins`);
          }
        } catch (smsError) {
          console.error('Failed to notify super admins about login:', smsError.message);
        }
      })(),
    ]).catch(err => {
      console.error('Error in SMS notification promises:', err);
    });

    // Generate token
    const token = JWTUtil.generateAccessToken(user);

    // Return user without password
    const { password: _, hosts, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  /**
   * Get current user profile
   * @param {String} userId - User ID
   * @returns {Object} - User profile with hosts
   */
  static async getProfile(userId) {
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
          },
          where: {
            isActive: true,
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
   * Change password
   * @param {String} userId - User ID
   * @param {String} currentPassword - Current password
   * @param {String} newPassword - New password
   */
  static async changePassword(userId, currentPassword, newPassword) {
    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isPasswordValid = await PasswordUtil.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Validate new password strength
    const passwordValidation = PasswordUtil.validateStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.errors.join(', '));
    }

    // Hash new password
    const hashedPassword = await PasswordUtil.hash(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Send password change confirmation SMS
    try {
      const formattedPhone = smsService.formatPhoneNumber(user.phone);
      if (formattedPhone) {
        const userName = `${user.firstName} ${user.lastName}`;
        const changeTime = new Date().toLocaleString('en-US', {
          timeZone: 'Africa/Accra',
          dateStyle: 'medium',
          timeStyle: 'short',
        });
        
        const message = `🔐 Password Changed Successfully\n\nHello ${userName}, your eBallot Box password was changed on ${changeTime}.\n\nIf you did not make this change, please contact support immediately.\n\neBallot Box Team`;
        
        await smsService.sendSMS(formattedPhone, message);
        console.log(`Password change confirmation SMS sent to ${userName}`);
      }
    } catch (smsError) {
      console.error('Failed to send password change SMS:', smsError.message);
      // Don't throw error - SMS failure shouldn't block password change
    }

    return { message: 'Password changed successfully' };
  }

  /**
   * Update user profile
   * @param {String} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Object} - Updated user
   */
  static async updateProfile(userId, updateData) {
    const { firstName, lastName, phone } = updateData;

    // Get current user data
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        firstName: true,
        lastName: true,
        phone: true,
      },
    });

    if (!currentUser) {
      throw new Error('User not found');
    }

    // Check if phone is already taken by another user
    if (phone && phone !== currentUser.phone) {
      const existingUser = await prisma.user.findFirst({
        where: {
          phone,
          id: { not: userId },
        },
      });

      if (existingUser) {
        throw new Error('Phone number already in use');
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(phone && { phone }),
      },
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
        createdAt: true,
        updatedAt: true,
      },
    });

    // Send profile update confirmation SMS (only if phone changed)
    try {
      const phoneChanged = phone && phone !== currentUser.phone;
      
      if (phoneChanged) {
        // Send to old phone number
        const oldFormattedPhone = smsService.formatPhoneNumber(currentUser.phone);
        if (oldFormattedPhone) {
          const oldMessage = `Profile Update Alert\n\nYour eBallot Box account phone number was changed. If you did not make this change, please contact support immediately.\n\neBallot Box Team`;
          await smsService.sendSMS(oldFormattedPhone, oldMessage);
          console.log(`Profile update alert sent to old phone: ${oldFormattedPhone}`);
        }

        // Send to new phone number
        const newFormattedPhone = smsService.formatPhoneNumber(phone);
        if (newFormattedPhone) {
          const userName = `${updatedUser.firstName} ${updatedUser.lastName}`;
          const newMessage = `Welcome ${userName}!\n\nYour phone number has been successfully updated in your eBallot Box account.\n\neBallot Box Team`;
          await smsService.sendSMS(newFormattedPhone, newMessage);
          console.log(`Profile update confirmation sent to new phone: ${newFormattedPhone}`);
        }
      } else if (firstName || lastName) {
        // Send general profile update notification
        const formattedPhone = smsService.formatPhoneNumber(updatedUser.phone);
        if (formattedPhone) {
          const message = `Profile Updated\n\nHello, your eBallot Box profile has been updated successfully.\n\neBallot Box Team`;
          await smsService.sendSMS(formattedPhone, message);
          console.log(`Profile update notification sent`);
        }
      }
    } catch (smsError) {
      console.error('Failed to send profile update SMS:', smsError.message);
      // Don't throw error - SMS failure shouldn't block profile update
    }

    return updatedUser;
  }

  /**
   * Request password reset (future enhancement)
   * @param {String} email - User email
   * @param {String} phone - User phone (for verification)
   */
  static async forgotPassword(phone) {
  const user = await prisma.user.findFirst({ where: { phone } });

  if (!user) {
    return { message: 'If an account with that phone number exists, a reset code has been sent.' };
  }

  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  const resetCodeExpiry = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { resetCode, resetCodeExpiry, resetCodeVerified: false },
  });

  try {
    const formattedPhone = smsService.formatPhoneNumber(phone);
    if (formattedPhone) {
      const userName = `${user.firstName} ${user.lastName}`;
      const message = `eBallot Box Password Reset\n\nHello ${userName},\n\nYour OTP reset code is: ${resetCode}\n\nThis code expires in 15 minutes. Do not share it with anyone.\n\nIf you did not request this, please ignore.\n\neBallot Box Team`;
      await smsService.sendSMS(formattedPhone, message);
    }
  } catch (smsError) {
    console.error('Failed to send password reset OTP SMS:', smsError.message);
    throw new Error('Failed to send OTP. Please try again.');
  }

  return { message: 'If an account with that phone number exists, a reset code has been sent.' };
}

static async verifyResetOtp(phone, otp) {
  const user = await prisma.user.findFirst({ where: { phone } });

  if (!user || !user.resetCode || !user.resetCodeExpiry) {
    throw new Error('No password reset was requested for this phone number.');
  }

  if (new Date() > user.resetCodeExpiry) {
    await prisma.user.update({
      where: { id: user.id },
      data: { resetCode: null, resetCodeExpiry: null, resetCodeVerified: false },
    });
    throw new Error('OTP has expired. Please request a new one.');
  }

  if (user.resetCode !== otp.toString().trim()) {
    throw new Error('Invalid OTP. Please check the code and try again.');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { resetCodeVerified: true },
  });

  return { message: 'OTP verified. You may now reset your password.', phone };
}

static async resetPassword(phone, newPassword) {
  const user = await prisma.user.findFirst({ where: { phone } });

  if (!user) throw new Error('User not found.');

  if (!user.resetCodeVerified) {
    throw new Error('OTP not verified. Please complete the verification step first.');
  }

  if (!user.resetCodeExpiry || new Date() > user.resetCodeExpiry) {
    await prisma.user.update({
      where: { id: user.id },
      data: { resetCode: null, resetCodeExpiry: null, resetCodeVerified: false },
    });
    throw new Error('Reset session has expired. Please start over.');
  }

  const passwordValidation = PasswordUtil.validateStrength(newPassword);
  if (!passwordValidation.isValid) {
    throw new Error(passwordValidation.errors.join(', '));
  }

  const hashedPassword = await PasswordUtil.hash(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      resetCode: null,
      resetCodeExpiry: null,
      resetCodeVerified: false,
    },
  });

  try {
    const formattedPhone = smsService.formatPhoneNumber(phone);
    if (formattedPhone) {
      const userName = `${user.firstName} ${user.lastName}`;
      const changeTime = new Date().toLocaleString('en-US', {
        timeZone: 'Africa/Accra',
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      const message = `Password Reset Successful\n\nHello ${userName}, your eBallot Box password was reset on ${changeTime}.\n\nIf you did not do this, contact support immediately.\n\neBallot Box Team`;
      await smsService.sendSMS(formattedPhone, message);
    }
  } catch (smsError) {
    console.error('Failed to send password reset confirmation SMS:', smsError.message);
  }

  return { message: 'Password reset successfully. You can now log in.' };
}
}

module.exports = AuthService;