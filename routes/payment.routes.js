// const express = require('express');
// const router = express.Router();
// const PaymentController = require('../controllers/payment.controller');
// const { protect } = require('../middlewares/auth.middlewares');
// const { isCompanyAdmin } = require('../middlewares/role.middleware');
// const validate = require('../middlewares/validation.middleware');
// const { validators } = require('../utils/validators');

// /**
//  * ============================================
//  * PUBLIC ROUTES (NO AUTHENTICATION REQUIRED)
//  * THESE MUST BE DEFINED FIRST!
//  * ============================================
//  */

// /**
//  * @route   POST /api/payments/paystack/webhook
//  * @desc    Paystack webhook
//  * @access  Public (Paystack)
//  */
// router.post('/paystack/webhook', PaymentController.paystackWebhook);

// /**
//  * @route   GET /api/payments/paystack/callback
//  * @desc    Paystack callback redirect page
//  * @access  Public
//  */
// router.get('/paystack/callback', PaymentController.paystackCallback);

// /**
//  * @route   POST /api/payments/paystack/initialize
//  * @desc    Initialize Paystack payment
//  * @access  Public
//  */
// router.post('/paystack/initialize', PaymentController.initializePaystack);

// /**
//  * @route   GET /api/payments/paystack/verify/:reference
//  * @desc    Verify Paystack payment
//  * @access  Public
//  */
// router.get('/paystack/verify/:reference', PaymentController.verifyPaystack);

// /**
//  * @route   POST /api/payments/appsnmobile/initialize
//  * @desc    Initialize Appsnmobile payment
//  * @access  Public
//  */
// router.post('/appsnmobile/initialize', PaymentController.initializeAppsnmobile);

// /**
//  * @route   GET /api/payments/:id
//  * @desc    Get payment by ID
//  * @access  Public
//  */
// router.get(
//   '/:id',
//   validators.uuidParam,
//   validate,
//   PaymentController.getPaymentById
// );

// /**
//  * ============================================
//  * PROTECTED ROUTES (AUTHENTICATION REQUIRED)
//  * Apply middleware ONLY to routes below this point
//  * ============================================
//  */
// router.use(protect);
// router.use(isCompanyAdmin);

// /**
//  * @route   GET /api/payments/contest/:contestId/stats
//  * @desc    Get payment statistics
//  * @access  Company Admin (own contests)
//  */
// router.get(
//   '/contest/:contestId/stats',
//   validators.contestIdParam,
//   validate,
//   PaymentController.getPaymentStats
// );

// /**
//  * @route   GET /api/payments/contest/:contestId
//  * @desc    Get payments for a contest
//  * @access  Company Admin (own contests)
//  */
// router.get(
//   '/contest/:contestId',
//   validators.uuidContestParam, 
//   validators.paginationQuery,
//   validate,
//   PaymentController.getContestPayments
// );

// module.exports = router;



const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/payment.controller');
const { protect } = require('../middlewares/auth.middlewares');
const { isCompanyAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');

/**
 * ============================================
 * PUBLIC ROUTES (NO AUTHENTICATION REQUIRED)
 * THESE MUST BE DEFINED FIRST!
 * ============================================
 */

/**
 * APPSNMOBILE PAYMENT ROUTES
 */
router.post('/appsnmobile/initialize', PaymentController.initializeAppsnmobile);

/**
 * COMMON PAYMENT ROUTES
 */

/**
 * PAYSTACK PAYMENT ROUTES
 */
router.post('/paystack/webhook', PaymentController.paystackWebhook);
router.get('/paystack/callback', PaymentController.paystackCallback);
router.post('/paystack/initialize', PaymentController.initializePaystack);
router.get('/paystack/verify/:reference', PaymentController.verifyPaystack);


/**
 * APPSNMOBILE PAYMENT ROUTES (FOR USSD)
 */
router.post('/appsnmobile/callback', PaymentController.appsnmobileCallback);
router.get('/appsnmobile/verify/:reference', PaymentController.verifyAppsnmobile);
router.post('/appsnmobile/test', PaymentController.testAppsnmobile);

/**
 * ARKESEL USSD PAYMENT ROUTES
 */
router.post('/arkesel/ussd-callback', PaymentController.arkeselUSSDCallback);
router.get('/arkesel/callback', PaymentController.arkeselCallback);
router.post('/arkesel/initialize', PaymentController.initializeArkesel);
router.get('/arkesel/verify/:reference', PaymentController.verifyArkesel);
router.post('/arkesel/complete', PaymentController.completeArkesel);
router.get('/arkesel/shortcode', PaymentController.getArkeselShortcode);




// Add this route BEFORE any routes with :id parameters
router.get('/my-ip', async (req, res) => {
  try {
    const proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    
    if (!proxyUrl) {
      return res.json({
        error: 'No proxy configured',
        message: 'QUOTAGUARDSTATIC_URL not found'
      });
    }
    
    const httpsAgent = new HttpsProxyAgent(proxyUrl);
    
    const response = await axios.get('https://api.ipify.org?format=json', {
      httpsAgent,
      timeout: 10000
    });
    
    res.json({
      staticIP: response.data.ip,
      message: `✅ Whitelist this IP in AppsNmobile: ${response.data.ip}`,
      proxyConfigured: true,
      proxyUrl: proxyUrl.includes('@') ? 'Configured (hidden for security)' : proxyUrl
    });
  } catch (error) {
    res.status(500).json({ 
      error: error.message,
      staticIP: null,
      message: 'Failed to detect IP'
    });
  }
});

// ... rest of your routes


router.get(
  '/:id',
  validators.uuidParam,
  validate,
  PaymentController.getPaymentById
);

/**
 * ============================================
 * PROTECTED ROUTES (AUTHENTICATION REQUIRED)
 * Apply middleware ONLY to routes below this point
 * ============================================
 */
router.use(protect);
router.use(isCompanyAdmin);

router.get(
  '/contest/:contestId/stats',
  validators.contestIdParam,
  validate,
  PaymentController.getPaymentStats
);

router.get(
  '/contest/:contestId',
  validators.uuidContestParam, 
  validators.paginationQuery,
  validate,
  PaymentController.getContestPayments
);


/**
 * ============================================
 * MANUAL PAYMENT COMPLETION (ADMIN USE ONLY)
 * ============================================
 */
router.post('/manual-complete/:reference', async (req, res) => {
  const { reference } = req.params;
  const PaymentService = require('../services/payment.service'); // adjust if needed

  try {
    console.log('🔧 Manual completion triggered for:', reference);

    const result = await PaymentService.completeUSSDPayment(reference, {
      manualTrigger: true,
      triggeredBy: req.user ? req.user.email : 'manual',
      triggeredAt: new Date().toISOString(),
    });

    return res.status(200).json({
      success: true,
      message: `Payment ${reference} manually completed successfully.`,
      result,
    });
  } catch (error) {
    console.error('❌ Manual completion error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error manually completing payment.',
    });
  }
});




module.exports = router;