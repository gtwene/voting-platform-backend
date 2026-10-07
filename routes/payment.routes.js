const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/payment.controller');
const ReconciliationController = require('../controllers/reconciliation.controller'); // ← ADD
const { protect } = require('../middlewares/auth.middlewares');
const { isCompanyAdmin } = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { validators } = require('../utils/validators');
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');
const prisma = require('../config/database');

/**
 * ============================================
 * PUBLIC ROUTES (NO AUTHENTICATION REQUIRED)
 * THESE MUST BE DEFINED FIRST!
 * ============================================
 */

router.post('/appsnmobile/initialize', PaymentController.initializeAppsnmobile);

router.post('/paystack/webhook', PaymentController.paystackWebhook);
router.get('/paystack/callback', PaymentController.paystackCallback);
router.post('/paystack/initialize', PaymentController.initializePaystack);
router.get('/paystack/verify/:reference', PaymentController.verifyPaystack);

router.post('/appsnmobile/callback', PaymentController.appsnmobileCallback);
router.get('/appsnmobile/verify/:reference', PaymentController.verifyAppsnmobile);
router.post('/appsnmobile/test', PaymentController.testAppsnmobile);

router.post('/arkesel/ussd-callback', PaymentController.arkeselUSSDCallback);
router.get('/arkesel/callback', PaymentController.arkeselCallback);
router.post('/arkesel/initialize', PaymentController.initializeArkesel);
router.get('/arkesel/verify/:reference', PaymentController.verifyArkesel);
router.post('/arkesel/complete', PaymentController.completeArkesel);
router.get('/arkesel/shortcode', PaymentController.getArkeselShortcode);

router.get('/my-ip', async (req, res) => {
  try {
    const proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    const proxyConfigured = Boolean(proxyUrl);
    const response = await axios.get('https://api.ipify.org?format=json', {
      ...(proxyConfigured ? { httpsAgent: new HttpsProxyAgent(proxyUrl) } : {}),
      timeout: 10000,
    });

    const outboundIP = response.data.ip;
    return res.json({
      outboundIP,
      staticIP: proxyConfigured ? outboundIP : null,
      isStatic: proxyConfigured,
      message: proxyConfigured
        ? `Whitelist this static outbound IP in AppsNmobile: ${outboundIP}`
        : `Current outbound IP: ${outboundIP}. It may change; configure static egress before whitelisting.`,
      proxyConfigured,
      proxyUrl: proxyUrl
        ? (proxyUrl.includes('@') ? 'Configured (hidden for security)' : proxyUrl)
        : null,
    });
  } catch (error) {
    return res.status(500).json({
      error: error.message,
      outboundIP: null,
      staticIP: null,
      message: 'Failed to detect IP',
    });
  }
});

// NOTE: /:id must stay AFTER all named public routes to avoid swallowing them
router.get(
  '/:id',
  validators.uuidParam,
  validate,
  PaymentController.getPaymentById
);

/**
 * ============================================
 * PROTECTED ROUTES (AUTHENTICATION REQUIRED)
 * ============================================
 */
router.use(protect);
router.use(isCompanyAdmin);

/**
 * @route   GET /api/payments/contest/:contestId/stats
 * @access  Company Admin / Super Admin
 */
router.get(
  '/contest/:contestId/stats',
  validators.contestIdParam,
  validate,
  PaymentController.getPaymentStats
);

/**
 * @route   GET /api/payments/contest/:contestId
 * @access  Company Admin / Super Admin
 */
router.get(
  '/contest/:contestId',
  validators.uuidContestParam,
  validators.paginationQuery,
  validate,
  PaymentController.getContestPayments
);

/**
 * @route   POST /api/payments/manual-complete/:reference
 * @desc    Manually mark a payment as completed (admin use only)
 * @access  Company Admin / Super Admin
 */
router.post('/manual-complete/:reference', async (req, res) => {
  const { reference } = req.params;
  const PaymentService = require('../services/payment.service');

  try {
    console.log('🔧 Manual completion triggered for:', reference);

    // Block manual completion of FAILED payments

const existing = await prisma.payment.findUnique({ where: { reference } });
if (!existing) {
  return res.status(404).json({ success: false, message: 'Payment not found.' });
}
if (existing.status === 'FAILED') {
  return res.status(400).json({
    success: false,
    message: `Cannot manually complete a FAILED payment. The money was not collected. Reference: ${reference}`,
  });
}

const result = await PaymentService.completeUSSDPayment(reference, {
  manualTrigger: true,
  triggeredBy:   req.user ? req.user.email : 'manual',
  triggeredAt:   new Date().toISOString(),
});

    // const result = await PaymentService.completeUSSDPayment(reference, {
    //   manualTrigger: true,
    //   triggeredBy:   req.user ? req.user.email : 'manual',
    //   triggeredAt:   new Date().toISOString(),
    // });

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

/**
 * ============================================
 * RECONCILIATION ROUTES
 * ============================================
 */

/**
 * @route   GET /api/payments/reconcile/:contestId/preview
 * @desc    Preview pending/ghost payment counts — no changes made
 * @access  Company Admin / Super Admin
 */
router.get(
  '/reconcile/:contestId/preview',
  ReconciliationController.previewReconciliation
);

/**
 * @route   POST /api/payments/reconcile/:contestId
 * @desc    Run full reconciliation — auto-completes legitimate paid-but-pending payments
 *          Covers both Paystack and AppsNmobile (USSD)
 * @access  Company Admin / Super Admin
 */
router.post(
  '/reconcile/:contestId',
  ReconciliationController.runReconciliation
);

module.exports = router;