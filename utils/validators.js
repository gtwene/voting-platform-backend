const { body, param, query, validationResult } = require('express-validator');

/**
 * Validation Rules and Helpers
 */

// Helper to format validation errors
const formatValidationErrors = (errors) => {
  return errors.array().map((error) => ({
    field: error.path,
    message: error.msg,
  }));
};

// Validation Rules
const validators = {
  // User Registration
  register: [
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('firstName')
      .trim()
      .notEmpty()
      .withMessage('First name is required')
      .isLength({ min: 2 })
      .withMessage('First name must be at least 2 characters'),
    body('lastName')
      .trim()
      .notEmpty()
      .withMessage('Last name is required')
      .isLength({ min: 2 })
      .withMessage('Last name must be at least 2 characters'),
    body('phone')
      .optional()
      .isMobilePhone()
      .withMessage('Valid phone number is required'),
    body('idNumber')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('ID number cannot be empty if provided'),
    // Host info (created during registration)
    body('hostName')
      .trim()
      .notEmpty()
      .withMessage('Organization/Event name is required')
      .isLength({ min: 3 })
      .withMessage('Organization name must be at least 3 characters'),
    body('hostEmail')
      .isEmail()
      .withMessage('Valid organization email is required')
      .normalizeEmail(),
    body('hostPhone')
      .isMobilePhone()
      .withMessage('Valid organization phone number is required'),
    body('hostDescription')
      .optional()
      .trim(),
  ],

  // User Login
  login: [
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],

  // Create Host
  createHost: [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Host name is required')
      .isLength({ min: 3 })
      .withMessage('Host name must be at least 3 characters'),
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('phone')
      .isMobilePhone()
      .withMessage('Valid phone number is required'),
    body('description')
      .optional()
      .trim(),
  ],

  grantPermission: [
    body('userId')
      .isUUID()
      .withMessage('Valid user ID is required'),
    body('resourceType')
      .isIn(['HOST', 'CONTEST', 'CATEGORY', 'CONTESTANT', 'ALL'])
      .withMessage('Invalid resource type. Must be HOST, CONTEST, CATEGORY, CONTESTANT, or ALL'),
    body('resourceId')
      .optional()
      .isUUID()
      .withMessage('Resource ID must be a valid UUID'),
    body('canView')
      .optional()
      .isBoolean()
      .withMessage('canView must be boolean'),
    body('canCreate')
      .optional()
      .isBoolean()
      .withMessage('canCreate must be boolean'),
    body('canEdit')
      .optional()
      .isBoolean()
      .withMessage('canEdit must be boolean'),
    body('canDelete')
      .optional()
      .isBoolean()
      .withMessage('canDelete must be boolean'),
    body('canManageAll')
      .optional()
      .isBoolean()
      .withMessage('canManageAll must be boolean'),
  ],

  updatePermission: [
    param('id')
      .isUUID()
      .withMessage('Invalid permission ID'),
    body('canView')
      .optional()
      .isBoolean()
      .withMessage('canView must be boolean'),
    body('canCreate')
      .optional()
      .isBoolean()
      .withMessage('canCreate must be boolean'),
    body('canEdit')
      .optional()
      .isBoolean()
      .withMessage('canEdit must be boolean'),
    body('canDelete')
      .optional()
      .isBoolean()
      .withMessage('canDelete must be boolean'),
    body('canManageAll')
      .optional()
      .isBoolean()
      .withMessage('canManageAll must be boolean'),
  ],

  // Update Host
  updateHost: [
    param('id')
      .isUUID()
      .withMessage('Invalid host ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 3 })
      .withMessage('Host name must be at least 3 characters'),
    body('email')
      .optional()
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('phone')
      .optional()
      .isMobilePhone()
      .withMessage('Valid phone number is required'),
    body('description')
      .optional()
      .trim(),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean'),
  ],

  // Create Contest
  createContest: [
    body('hostId')
      .isUUID()
      .withMessage('Valid host ID is required'),
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Contest title is required')
      .isLength({ min: 3 })
      .withMessage('Title must be at least 3 characters'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Description is required'),
    body('startDate')
      .isISO8601()
      .withMessage('Valid start date is required'),
    body('endDate')
      .optional()
      .isISO8601()
      .withMessage('Valid end date is required'),
    body('votePrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Vote price must be a positive number'),
  ],

  // Update Contest
  updateContest: [
    param('id')
      .isUUID()
      .withMessage('Invalid contest ID'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3 })
      .withMessage('Title must be at least 3 characters'),
    body('description')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Description cannot be empty'),
    body('startDate')
      .optional()
      .isISO8601()
      .withMessage('Valid start date is required'),
    body('endDate')
      .optional()
      .isISO8601()
      .withMessage('Valid end date is required'),
    body('status')
      .optional()
      .isIn(['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED'])
      .withMessage('Invalid status'),
    body('isPaused')
      .optional()
      .isBoolean()
      .withMessage('isPaused must be a boolean'),
    body('showResults')
      .optional()
      .isBoolean()
      .withMessage('showResults must be a boolean'),
    body('votePrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Vote price must be a positive number'),
  ],

  // Create Category
  createCategory: [
    body('contestId')
      .isUUID()
      .withMessage('Valid contest ID is required'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Category name is required')
      .isLength({ min: 2 })
      .withMessage('Category name must be at least 2 characters'),
    body('description')
      .optional()
      .trim(),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a positive integer'),
  ],

  // Update Category
  updateCategory: [
    param('id')
      .isUUID()
      .withMessage('Invalid category ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage('Category name must be at least 2 characters'),
    body('description')
      .optional()
      .trim(),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a positive integer'),
  ],

  // Create Contestant
  createContestant: [
    body('categoryId')
      .isUUID()
      .withMessage('Valid category ID is required'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Contestant name is required')
      .isLength({ min: 2 })
      .withMessage('Contestant name must be at least 2 characters'),
    body('bio')
      .optional()
      .trim(),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a positive integer'),
  ],

  // Update Contestant
  updateContestant: [
    param('id')
      .isUUID()
      .withMessage('Invalid contestant ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage('Contestant name must be at least 2 characters'),
    body('bio')
      .optional()
      .trim(),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a positive integer'),
  ],

  // Cast Vote
  castVote: [
    body('contestId')
      .isUUID()
      .withMessage('Valid contest ID is required'),
    body('categoryId')
      .isUUID()
      .withMessage('Valid category ID is required'),
    body('contestantId')
      .isUUID()
      .withMessage('Valid contestant ID is required'),
    body('voteCount')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Vote count must be at least 1'),
    body('voterName')
      .optional({ checkFalsy: true })
      .trim(),
    body('voterEmail')
      .optional({ checkFalsy: true })
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('voterPhone')
      .optional()
      .isMobilePhone()
      .withMessage('Valid phone number is required'),
  ],

  // UUID Param
  uuidParam: [
    param('id')
      .isUUID()
      .withMessage('Invalid ID format'),
  ],

  // UUID Params for specific fields
  contestIdParam: [
    param('contestId')
      .isUUID()
      .withMessage('Invalid contest ID format'),
  ],

  categoryIdParam: [
    param('categoryId')
      .isUUID()
      .withMessage('Invalid category ID format'),
  ],

  // Pagination Query
  paginationQuery: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('pageSize')
      .optional()
      .isInt({ min: 1, max: 10000 })
      .withMessage('Page size must be between 1 and 100'),
  ],

  uuidContestParam: [
    param('contestId')
      .isUUID()
      .withMessage('Invalid contest ID format'),
  ],

  forgotPassword: [
  body('phone').trim().notEmpty().withMessage('Phone number is required')
    .isMobilePhone().withMessage('Please provide a valid phone number'),
],

verifyResetOtp: [
  body('phone').trim().notEmpty().withMessage('Phone number is required')
    .isMobilePhone().withMessage('Please provide a valid phone number'),
  body('otp').trim().notEmpty().withMessage('OTP code is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be exactly 6 digits')
    .isNumeric().withMessage('OTP must contain only digits'),
],

resetPassword: [
  body('phone').trim().notEmpty().withMessage('Phone number is required')
    .isMobilePhone().withMessage('Please provide a valid phone number'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
],

};

module.exports = {
  validators,
  formatValidationErrors,
  validationResult,
};