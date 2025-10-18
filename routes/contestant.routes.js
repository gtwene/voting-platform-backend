const express = require('express');
const router = express.Router();
const ContestantController = require('../controllers/contestant.controller');
const { 
  isCompanyAdmin, 
  checkContestantOwnership,
  checkCategoryOwnership 
} = require('../middlewares/role.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const { protect } = require('../middlewares/auth.middlewares');

router.use(protect);

// Create contestant (check category ownership)
router.post(
  '/',
  isCompanyAdmin,
  uploadSingle('photo'),
  checkCategoryOwnership, // Validates user owns the categoryId in body
  validators.createContestant,
  validate,
  ContestantController.createContestant
);

// Get contestants by category (check category ownership)
router.get(
  '/category/:categoryId',
  isCompanyAdmin,
  checkCategoryOwnership,
  validators.categoryIdParam,
  validate,
  ContestantController.getCategoryContestants
);

// Get contestant by ID (check contestant ownership)
router.get(
  '/:id',
  isCompanyAdmin,
  checkContestantOwnership,
  validators.uuidParam,
  validate,
  ContestantController.getContestantById
);

// Update contestant (check contestant ownership)
router.put(
  '/:id',
  isCompanyAdmin,
  uploadSingle('photo'),
  checkContestantOwnership,
  validators.updateContestant,
  validate,
  ContestantController.updateContestant
);

// Delete contestant (check contestant ownership)
router.delete(
  '/:id',
  isCompanyAdmin,
  checkContestantOwnership,
  validators.uuidParam,
  validate,
  ContestantController.deleteContestant
);

// Reorder contestants (validate in controller)
router.put(
  '/reorder',
  isCompanyAdmin,
  ContestantController.reorderContestants
);

// Get contestant stats (check contestant ownership)
router.get(
  '/:id/stats',
  isCompanyAdmin,
  checkContestantOwnership,
  validators.uuidParam,
  validate,
  ContestantController.getContestantStats
);

module.exports = router;
