// ============================================
// routes/superadmin.routes.js
// FIXED - Removed host-related routes
// ============================================

const express = require('express');
const router = express.Router();
const superAdminController = require('../controllers/superadmin.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/rbac.middleware');
const { validate, schemas } = require('../middlewares/validation.middleware');

// ✅ Public routes (before authentication) - MOVED TO TOP
router.get('/votes', superAdminController.getAllVotes);

// All routes below require SUPER_ADMIN role
router.use(authMiddleware);
router.use(checkRole('SUPER_ADMIN'));

// ============================================
// USER MANAGEMENT
// ============================================
router.get('/users', superAdminController.getAllUsers);
router.get('/users/pending', superAdminController.getPendingUsers);
router.get('/users/:id', superAdminController.getUser);
router.post('/users', validate(schemas.register), superAdminController.createUser);
router.put('/users/:id', superAdminController.updateUser);
router.delete('/users/:id', superAdminController.deleteUser);
router.patch('/users/:id/verify', superAdminController.verifyUser);
router.patch('/users/:id/approve', superAdminController.approveUser);
router.patch('/users/:id/reject', superAdminController.rejectUser);

// ============================================
// CONTEST MANAGEMENT
// ============================================
router.get('/contests', superAdminController.getAllContests);
router.patch('/contests/:id/status', superAdminController.updateContestStatus);
router.delete('/contests/:id', superAdminController.deleteContest);

// ============================================
// SYSTEM ANALYTICS
// ============================================
router.get('/analytics', superAdminController.getSystemAnalytics);
router.get('/analytics/global', superAdminController.getGlobalAnalytics);
router.get('/analytics/contests/:contestId', superAdminController.getContestDetailedAnalytics);
router.get('/health', superAdminController.getDatabaseHealth);

// ============================================
// TRANSACTION & PAYMENT MANAGEMENT
// ============================================
router.get('/transactions', superAdminController.getAllTransactions);

// ❌ REMOVED HOST ROUTES - No longer needed
// router.get('/hosts', superAdminController.getAllHosts);
// router.delete('/hosts/:id', superAdminController.deleteHost);

module.exports = router;