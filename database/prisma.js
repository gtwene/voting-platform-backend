// ============================================
// database/prisma.js
// Prisma Client for MySQL
// ============================================

const { PrismaClient } = require('@prisma/client');
const config = require('../config/env');

class PrismaService {
  constructor() {
    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: config.database.url,
        },
      },
      log: config.nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async connect() {
    try {
      await this.prisma.$connect();
      console.log('✅ Prisma connected to MySQL database');
    } catch (error) {
      console.error('❌ Failed to connect to MySQL:', error.message);
      process.exit(1);
    }
  }

  async disconnect() {
    await this.prisma.$disconnect();
    console.log('🔌 Prisma disconnected from MySQL');
  }

  getClient() {
    return this.prisma;
  }

  // Health check
  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', database: 'mysql' };
    } catch (error) {
      return { status: 'unhealthy', database: 'mysql', error: error.message };
    }
  }
}

module.exports = new PrismaService();