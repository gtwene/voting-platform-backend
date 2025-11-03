// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');
// const { ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE } = require('../config/constants');
// const config = require('../config/env');

// // Ensure upload directories exist
// const uploadDirs = {
//   hosts: path.join(config.uploadPath, 'hosts'),
//   contests: path.join(config.uploadPath, 'contests'),
//   contestants: path.join(config.uploadPath, 'contestants'),
// };

// Object.values(uploadDirs).forEach((dir) => {
//   if (!fs.existsSync(dir)) {
//     fs.mkdirSync(dir, { recursive: true });
//   }
// });

// // Storage configuration
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     let uploadPath = config.uploadPath;

//     // Determine upload path based on field name
//     if (file.fieldname === 'logo') {
//       uploadPath = uploadDirs.hosts;
//     } else if (file.fieldname === 'banner') {
//       uploadPath = uploadDirs.contests;
//     } else if (file.fieldname === 'photo') {
//       uploadPath = uploadDirs.contestants;
//     }

//     cb(null, uploadPath);
//   },
//   filename: (req, file, cb) => {
//     // Generate unique filename: timestamp-randomstring-originalname
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
//     cb(null, uniqueSuffix + path.extname(file.originalname));
//   },
// });

// // File filter
// const fileFilter = (req, file, cb) => {
//   if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
//     cb(null, true);
//   } else {
//     cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed'), false);
//   }
// };

// // Multer upload configuration
// const upload = multer({
//   storage: storage,
//   limits: {
//     fileSize: MAX_FILE_SIZE,
//   },
//   fileFilter: fileFilter,
// });

// // Upload middleware variants
// const uploadSingle = (fieldName) => upload.single(fieldName);
// const uploadMultiple = (fieldName, maxCount = 5) => upload.array(fieldName, maxCount);

// /**
//  * Delete file helper
//  * @param {String} filePath - Path to file
//  */
// const deleteFile = (filePath) => {
//   if (fs.existsSync(filePath)) {
//     fs.unlinkSync(filePath);
//   }
// };

// /**
//  * Get file URL
//  * @param {String} filename - File name
//  * @param {String} type - Type (hosts/contests/contestants)
//  */
// const getFileUrl = (filename, type = '') => {
//   if (!filename) return null;
//   return `/uploads/${type}/${filename}`;
// };

// module.exports = {
//   uploadSingle,
//   uploadMultiple,
//   deleteFile,
//   getFileUrl,
// };


const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const path = require('path');
const { ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE } = require('../config/constants');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Cloudinary storage for different upload types
const createCloudinaryStorage = (folder) => {
  return new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: `nfa-voting/${folder}`, // Organized folders
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ width: 1000, height: 1000, crop: 'limit' }], // Auto-resize
    },
  });
};

// Storage configuration based on field name
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // This won't be used with Cloudinary, but kept for compatibility
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

// Cloudinary storage by type
const storageConfig = {
  logo: createCloudinaryStorage('hosts'),
  banner: createCloudinaryStorage('contests'),
  photo: createCloudinaryStorage('contestants'),
};

// Dynamic multer upload based on field name
const getUploadMiddleware = (fieldName) => {
  const cloudinaryStorage = storageConfig[fieldName];
  
  return multer({
    storage: cloudinaryStorage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
      if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed'), false);
      }
    },
  });
};

// Upload middleware variants
const uploadSingle = (fieldName) => {
  return getUploadMiddleware(fieldName).single(fieldName);
};

const uploadMultiple = (fieldName, maxCount = 5) => {
  return getUploadMiddleware(fieldName).array(fieldName, maxCount);
};

/**
 * Delete file from Cloudinary
 * @param {String} fileUrl - Cloudinary URL
 */
const deleteFile = async (fileUrl) => {
  if (!fileUrl) return;
  
  try {
    // Extract public_id from Cloudinary URL
    const urlParts = fileUrl.split('/');
    const filename = urlParts[urlParts.length - 1];
    const publicId = `nfa-voting/${urlParts[urlParts.length - 2]}/${filename.split('.')[0]}`;
    
    await cloudinary.uploader.destroy(publicId);
    console.log(`✅ Deleted file from Cloudinary: ${publicId}`);
  } catch (error) {
    console.error('❌ Error deleting file from Cloudinary:', error);
  }
};

/**
 * Get file URL (now returns Cloudinary URL)
 * @param {String} filename - File name or full URL
 * @param {String} type - Type (hosts/contests/contestants) - not used with Cloudinary
 */
const getFileUrl = (filename, type = '') => {
  if (!filename) return null;
  // If already a full URL, return as-is
  if (filename.startsWith('http')) return filename;
  // Otherwise construct local URL (fallback)
  return `/uploads/${type}/${filename}`;
};

module.exports = {
  uploadSingle,
  uploadMultiple,
  deleteFile,
  getFileUrl,
  cloudinary, // Export for direct use if needed
};