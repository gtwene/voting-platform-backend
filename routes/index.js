const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const hostRoutes = require('./host.routes');
const contestRoutes = require('./contest.routes');
const categoryRoutes = require('./category.routes');
const contestantRoutes = require('./contestant.routes');
const voteRoutes = require('./vote.routes');
const paymentRoutes = require('./payment.routes');
const permissionRoutes = require('./permission.routes'); // ✅ ADD THIS
const analyticsRoutes = require('./analytics.routes')
const snapshotRoutes = require('./snapshot.routes');
const testRoutes = require('./test.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/hosts', hostRoutes);
router.use('/contests', contestRoutes);
router.use('/categories', categoryRoutes);
router.use('/contestants', contestantRoutes);
router.use('/votes', voteRoutes);
router.use('/payments', paymentRoutes);
router.use('/permissions', permissionRoutes); // ✅ ADD THIS
router.use('/analytics', analyticsRoutes);
router.use('/snapshots', snapshotRoutes);  
router.use('/test', testRoutes);

// API info route
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'NFA Voting Platform API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      hosts: '/api/hosts',
      contests: '/api/contests',
      categories: '/api/categories',
      contestants: '/api/contestants',
      votes: '/api/votes',
      payments: '/api/payments',
      permissions: '/api/permissions', // ✅ ADD THIS
       test: '/api/test',
    },
  });
});

module.exports = router;