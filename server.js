const app = require('./app');
const config = require('./config/env');
const prisma = require('./config/database');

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
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err.message);
  server.close(() => {
    process.exit(1);
  });
});

// Handle SIGTERM
process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  server.close(() => {
    console.log('✅ Process terminated');
  });
});