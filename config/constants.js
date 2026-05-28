const USER_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  COMPANY_ADMIN: 'COMPANY_ADMIN',
  SUB_ADMIN: 'SUB_ADMIN',
  USER: 'USER'
};

module.exports = {

  USER_ROLES,
  
  // User Roles
  ROLES: {
    SUPER_ADMIN: 'SUPER_ADMIN',
    COMPANY_ADMIN: 'COMPANY_ADMIN',
    SUB_ADMIN: 'SUB_ADMIN',
    VOTER: 'VOTER',
  },

  //Resource types for permissions
   RESOURCE_TYPES: {
    HOST: 'HOST',
    CONTEST: 'CONTEST',
    CATEGORY: 'CATEGORY',
    CONTESTANT: 'CONTESTANT',
    ALL: 'ALL',
  },

  // Approval Status
  APPROVAL_STATUS: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
  },

  // Contest Status
  CONTEST_STATUS: {
    DRAFT: 'DRAFT',
    ACTIVE: 'ACTIVE',
    PAUSED: 'PAUSED',
    ENDED: 'ENDED',
  },

  // Payment Status
  PAYMENT_STATUS: {
  PENDING:    'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED:  'COMPLETED',
  FAILED:     'FAILED',
},

  // Payment Methods
  PAYMENT_METHODS: {
    MOBILE_MONEY: 'MOBILE_MONEY',
    PAYSTACK: 'PAYSTACK',
    APPSNMOBILE: 'APPSNMOBILE',
    USSD: 'USSD',
  },

  // File Upload
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB

  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 10000,
};