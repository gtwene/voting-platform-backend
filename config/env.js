// config/env.js
require('dotenv').config();

const config = {
  nodeEnv: process.env.NODE_ENV || 'production',
  port: process.env.PORT || 5000,
  databaseUrl: process.env.DATABASE_URL,

   cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  // canonical (nested) shape
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || process.env.JWT_EXPIRE || '7d',
    refreshSecret: process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET,
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '30d',
  },

  maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
  uploadPath: process.env.UPLOAD_PATH || './uploads',

  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY,
    publicKey: process.env.PAYSTACK_PUBLIC_KEY,
    callbackUrl: process.env.PAYSTACK_CALLBACK_URL,
  },

  appsnmobile: {
    apiKey: process.env.APPSNMOBILE_API_KEY,
    apiSecret: process.env.APPSNMOBILE_API_SECRET,
    callbackUrl: process.env.APPSNMOBILE_CALLBACK_URL,
  },

  frontendUrl: process.env.FRONTEND_URL || '',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
};

// ✅ legacy aliases so existing code (like your JWTUtil) keeps working
config.jwtSecret  = config.jwt.secret;
config.jwtExpire  = config.jwt.expiresIn;

if (!config.jwt.secret) {
  console.error('❌ Missing required environment variable: JWT_SECRET');
  process.exit(1);
}

module.exports = config;
