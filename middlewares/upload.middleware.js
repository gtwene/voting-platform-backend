const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE } = require('../config/constants');
const config = require('../config/env');

// Ensure upload directories exist
const uploadDirs = {
  hosts: path.join(config.uploadPath, 'hosts'),
  contests: path.join(config.uploadPath, 'contests'),
  contestants: path.join(config.uploadPath, 'contestants'),
};

Object.values(uploadDirs).forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = config.uploadPath;

    // Determine upload path based on field name
    if (file.fieldname === 'logo') {
      uploadPath = uploadDirs.hosts;
    } else if (file.fieldname === 'banner') {
      uploadPath = uploadDirs.contests;
    } else if (file.fieldname === 'photo') {
      uploadPath = uploadDirs.contestants;
    }

    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-randomstring-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed'), false);
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: fileFilter,
});

// Upload middleware variants
const uploadSingle = (fieldName) => upload.single(fieldName);
const uploadMultiple = (fieldName, maxCount = 5) => upload.array(fieldName, maxCount);

/**
 * Delete file helper
 * @param {String} filePath - Path to file
 */
const deleteFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

/**
 * Get file URL
 * @param {String} filename - File name
 * @param {String} type - Type (hosts/contests/contestants)
 */
const getFileUrl = (filename, type = '') => {
  if (!filename) return null;
  return `/uploads/${type}/${filename}`;
};

module.exports = {
  uploadSingle,
  uploadMultiple,
  deleteFile,
  getFileUrl,
};