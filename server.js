const app    = require('./app');
const config = require('./config/env');
const prisma = require('./config/database');
const cron   = require('node-cron');
const SnapshotService = require('./services/snapshot.service');

const PORT = config.port;

// Start server
const server = app.listen(PORT, async () => {
  console.log('\n🚀 ========================================');
  console.log(`✅ Server running in ${config.nodeEnv} mode`);
  console.log(`✅ Listening on port ${PORT}`);
  console.log(`✅ API: http://localhost:${PORT}/api`);
  console.log(`✅ Health: http://localhost:${PORT}/health`);
  console.log('🚀 ========================================\n');

  // Test database connection
  try {
    await prisma.$connect();
    console.log('✅ Database connected successfully\n');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }

  // ── Hourly vote snapshot cron job ────────────────────────────────────────
  // Runs at minute 0 of every hour: 1:00, 2:00, 3:00 ...
  cron.schedule('0 * * * *', async () => {
    console.log('📸 Running hourly vote snapshots...');
    try {
      const result = await SnapshotService.takeHourlySnapshots();
      console.log(`📸 Hourly snapshots done: ${result.succeeded}/${result.total} contests`);
    } catch (err) {
      console.error('❌ Hourly snapshot failed:', err.message);
    }
  });

  // ── Daily prune cron job ─────────────────────────────────────────────────
  // Runs at 3:00 AM every day — deletes auto snapshots older than 7 days
  cron.schedule('0 3 * * *', async () => {
    console.log('🧹 Pruning old snapshots...');
    try {
      await SnapshotService.pruneOldSnapshots();
      console.log('🧹 Old snapshots pruned');
    } catch (err) {
      console.error('❌ Snapshot pruning failed:', err.message);
    }
  });

   cron.schedule('30 * * * *', async () => {
    console.log('⏰ Checking for stale pending payments...');
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      const expiredPayments = await prisma.payment.updateMany({
        where: {
          status: 'PENDING',
          method: 'USSD',
          createdAt: { lt: oneHourAgo },
        },
        data: { status: 'FAILED' },
      });

      const expiredVotes = await prisma.vote.updateMany({
        where: {
          status: 'PENDING',
          createdAt: { lt: oneHourAgo },
        },
        data: { status: 'FAILED' },
      });

      if (expiredPayments.count > 0 || expiredVotes.count > 0) {
        console.log(`⏰ Expired ${expiredPayments.count} stale payments, ${expiredVotes.count} stale votes`);
      } else {
        console.log('⏰ No stale pending payments found');
      }
    } catch (err) {
      console.error('❌ Pending payment expiry failed:', err.message);
    }
  });


  cron.schedule('15 * * * *', async () => {
    try {
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);

      const expiredPaystack = await prisma.payment.updateMany({
        where: {
          status: 'PENDING',
          method: 'PAYSTACK',
          createdAt: { lt: thirtyMinsAgo },
        },
        data: { status: 'FAILED' },
      });

      if (expiredPaystack.count > 0) {
        console.log(`⏰ Expired ${expiredPaystack.count} stale Paystack payments`);
      }
    } catch (err) {
      console.error('❌ Paystack expiry check failed:', err.message);
    }
  });

  console.log('📸 Vote snapshot cron jobs scheduled (hourly + daily prune)\n');
   console.log('⏰ Payment expiry cron jobs scheduled (USSD @:30, Paystack @:15)\n');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err.message);
  server.close(() => { process.exit(1); });
});

// Handle SIGTERM
process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  server.close(() => { console.log('✅ Process terminated'); });
});