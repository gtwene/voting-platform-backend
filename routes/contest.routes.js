const express = require('express');
const router = express.Router();
const ContestController = require('../controllers/contest.controller');
const { 
  isCompanyAdmin, 
  isSuperAdmin, 
  checkContestOwnership,
  checkHostOwnership 
} = require('../middlewares/role.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const { protect } = require('../middlewares/auth.middlewares');

// Public Routes
router.get('/public', ContestController.getPublicContests);
router.get('/public-stats', ContestController.getPublicStats);
router.get('/:id/public', validators.uuidParam, validate, ContestController.getPublicContest);

// Protected Routes
router.use(protect);

// Super Admin - Get all contests
router.get(
  '/admin/all',
  isSuperAdmin,
  validators.paginationQuery,
  validate,
  ContestController.getAllContests
);

// Create contest (check host ownership on creation)
router.post(
  '/',
  isCompanyAdmin,
  uploadSingle('banner'),
  checkHostOwnership, // Validates user owns the hostId in body
  validators.createContest,
  validate,
  ContestController.createContest
);

// Get user's contests
router.get(
  '/',
  isCompanyAdmin,
  validators.paginationQuery,
  validate,
  ContestController.getUserContests
);

// Get contest stats (with ownership check)
router.get(
  '/:id/stats',
  isCompanyAdmin,
  checkContestOwnership,
  validators.uuidParam,
  validate,
  ContestController.getContestStats
);


router.get(
  '/:id/results',
  isCompanyAdmin,          // Company Admin + Super Admin can access
  ContestController.getContestResults
);

// Get contest by ID (with ownership check)
router.get(
  '/:id',
  isCompanyAdmin,
  checkContestOwnership,
  validators.uuidParam,
  validate,
  ContestController.getContestById
);

// Update contest (with ownership check)
router.put(
  '/:id',
  isCompanyAdmin,
  checkContestOwnership,
  uploadSingle('banner'),
  validators.updateContest,
  validate,
  ContestController.updateContest
);

// Delete contest (with ownership check)
router.delete(
  '/:id',
  isCompanyAdmin,
  checkContestOwnership,
  validators.uuidParam,
  validate,
  ContestController.deleteContest
);

// Toggle pause (with ownership check)
router.patch(
  '/:id/toggle-pause',
  isCompanyAdmin,
  checkContestOwnership,
  validators.uuidParam,
  validate,
  ContestController.togglePause
);

// Toggle results (with ownership check)
router.patch(
  '/:id/toggle-results',
  isCompanyAdmin,
  checkContestOwnership,
  validators.uuidParam,
  validate,
  ContestController.toggleResults
);

module.exports = router;
