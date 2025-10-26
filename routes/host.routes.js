const express = require('express');
const router = express.Router();
const HostController = require('../controllers/host.controller');
const { 
  isCompanyAdmin, 
  isSuperAdmin, 
  checkHostOwnership
} = require('../middlewares/role.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const { protect } = require('../middlewares/auth.middlewares');

router.use(protect);

router.get(
  '/admin/all',
  isSuperAdmin,
  validators.paginationQuery,
  validate,
  HostController.getAllHosts
);

router.post(
  '/',
  isCompanyAdmin,
  uploadSingle('logo'),
  validators.createHost,
  validate,
  HostController.createHost
);

router.get(
  '/',
  isCompanyAdmin,
  validators.paginationQuery,
  validate,
  HostController.getUserHosts
);

router.get(
  '/:id',
  isCompanyAdmin,
  checkHostOwnership,
  validators.uuidParam,
  validate,
  HostController.getHostById
);

router.put(
  '/:id',
  isCompanyAdmin,
  checkHostOwnership,
  uploadSingle('logo'),
  validators.updateHost,
  validate,
  HostController.updateHost
);

router.delete(
  '/:id',
  isCompanyAdmin,
  checkHostOwnership,
  validators.uuidParam,
  validate,
  HostController.deleteHost
);

router.patch(
  '/:id/toggle-status',
  isCompanyAdmin,
  checkHostOwnership,
  validators.uuidParam,
  validate,
  HostController.toggleStatus
);

// ✅ NEW: Transfer ownership (Super Admin only)
router.post(
  '/:id/transfer',
  isSuperAdmin,
  validators.uuidParam,
  validate,
  HostController.transferOwnership
);

module.exports = router;