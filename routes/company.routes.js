// ============================================
// routes/company.routes.js
// Company Portal Routes
// ============================================

const express = require('express');
const router = express.Router();
const companyController = require('../controllers/company.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/rbac.middleware');
const { validate, schemas } = require('../middlewares/validation.middleware');

// All routes require authentication and COMPANY_ADMIN role
router.use(authMiddleware);
router.use(checkRole('COMPANY_ADMIN'));

// router.post(
//   '/contests',
//   checkRole(['COMPANY_ADMIN', 'ADMINISTRATOR']),
//   validate(schemas.createContest),
//   contestController.createContest
// );


// Host routes
router.post('/hosts', validate(schemas.createHost), companyController.createHost);
router.get('/hosts', companyController.getHosts);
router.get('/hosts/:id', companyController.getHost);
router.put('/hosts/:id', companyController.updateHost);
router.delete('/hosts/:id', companyController.deleteHost);

// Contest routes
router.post('/contests', validate(schemas.createContest), companyController.createContest);
router.get('/contests', companyController.getContests);
router.get('/contests/:id', companyController.getContest);
router.put('/contests/:id', companyController.updateContest);
router.delete('/contests/:id', companyController.deleteContest);
router.patch('/contests/:id/pause', companyController.pauseContest);
router.patch('/contests/:id/resume', companyController.resumeContest);
router.patch('/contests/:id/toggle-results', companyController.toggleResults);
router.patch('/contests/:id/schedule-end', companyController.scheduleEnd);

// Category routes
router.post('/categories', validate(schemas.createCategory), companyController.createCategory);
router.get('/categories', companyController.getCategories);
router.put('/categories/:id', companyController.updateCategory);
router.delete('/categories/:id', companyController.deleteCategory);

// Contestant routes
router.post('/contestants', validate(schemas.createContestant), companyController.createContestant);
router.get('/contestants', companyController.getContestants);
router.put('/contestants/:id', companyController.updateContestant);
router.delete('/contestants/:id', companyController.deleteContestant);

// Vote routes
router.post('/votes/manual', validate(schemas.addManualVote), companyController.addManualVote);

// Analytics routes
router.get('/contests/:contestId/analytics', companyController.getContestAnalytics);
router.get('/contests/:contestId/analytics/daily', companyController.getDailyAnalytics);
router.get('/contests/:contestId/analytics/payments', companyController.getPaymentAnalytics);
router.get('/contests/:contestId/voters', companyController.getVoterHistory);

module.exports = router;