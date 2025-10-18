const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/category.controller');
const { protect } = require('../middlewares/auth.middlewares');
const { isCompanyAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');

/**
 * All routes require authentication and Company Admin role
 */
router.use(protect);
router.use(isCompanyAdmin);

/**
 * @route   POST /api/categories
 * @desc    Create new category
 * @access  Company Admin
 */
router.post(
  '/',
  validators.createCategory,
  validate,
  CategoryController.createCategory
);

/**
 * @route   PUT /api/categories/reorder
 * @desc    Reorder categories
 * @access  Company Admin
 */
router.put('/reorder', CategoryController.reorderCategories);

/**
 * @route   GET /api/categories/contest/:contestId
 * @desc    Get categories for a contest
 * @access  Company Admin (own contests)
 */
router.get(
  '/contest/:contestId',
  validators.contestIdParam,
  validate,
  CategoryController.getContestCategories
);

/**
 * @route   GET /api/categories/:id
 * @desc    Get category by ID
 * @access  Company Admin (own categories)
 */
router.get(
  '/:id',
  validators.uuidParam,
  validate,
  CategoryController.getCategoryById
);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update category
 * @access  Company Admin (own categories)
 */
router.put(
  '/:id',
  validators.updateCategory,
  validate,
  CategoryController.updateCategory
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete category
 * @access  Company Admin (own categories)
 */
router.delete(
  '/:id',
  validators.uuidParam,
  validate,
  CategoryController.deleteCategory
);

module.exports = router;


// const express = require('express');
// const router = express.Router();
// const CategoryController = require('../controllers/category.controller');
// const { 
//   isCompanyAdmin, 
//   checkCategoryOwnership,
//   checkContestOwnership 
// } = require('../middlewares/role.middleware');
// const validate = require('../middlewares/validation.middleware');
// const { validators } = require('../utils/validators');
// const { protect } = require('../middlewares/auth.middlewares');

// router.use(protect);

// // Create category (check contest ownership)
// router.post(
//   '/',
//   isCompanyAdmin,
//   checkContestOwnership, // Validates user owns the contestId in body
//   validators.createCategory,
//   validate,
//   CategoryController.createCategory
// );

// // Get categories by contest (check contest ownership)
// router.get(
//   '/contest/:contestId',
//   isCompanyAdmin,
//   checkContestOwnership,
//   validators.uuidParam,
//   validate,
//   CategoryController.getCategoriesByContest
// );

// // Get category by ID (check category ownership)
// router.get(
//   '/:id',
//   isCompanyAdmin,
//   checkCategoryOwnership,
//   validators.uuidParam,
//   validate,
//   CategoryController.getCategoryById
// );

// // Update category (check category ownership)
// router.put(
//   '/:id',
//   isCompanyAdmin,
//   checkCategoryOwnership,
//   validators.updateCategory,
//   validate,
//   CategoryController.updateCategory
// );

// // Delete category (check category ownership)
// router.delete(
//   '/:id',
//   isCompanyAdmin,
//   checkCategoryOwnership,
//   validators.uuidParam,
//   validate,
//   CategoryController.deleteCategory
// );

// // Reorder categories (check contest ownership via body)
// router.put(
//   '/reorder',
//   isCompanyAdmin,
//   // Note: contestId should be in body, validate in controller
//   CategoryController.reorderCategories
// );

// module.exports = router;