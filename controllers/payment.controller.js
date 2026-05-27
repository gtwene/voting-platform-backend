const crypto = require('crypto');
const PaymentService = require('../services/payment.service');
const ArkeselService = require('../services/arkesel.service');
const ApiResponse = require('../utils/response.util');

/**
 * Payment Controller
 */
class PaymentController {

  /**
 * AppsNmobile payment callback
 * @route POST /api/payments/appsnmobile/callback
 */
static async appsnmobileCallback(req, res) {
  try {
    console.log('========================================');
    console.log('📥 AppsNmobile Callback Received');
    console.log('========================================');
    console.log('Body:', req.body);
    console.log('========================================');

    const callbackData = req.body;

    if (!callbackData.trans_ref) {
      console.error('❌ Missing transaction reference in callback');
      return res.status(400).json({
        success: false,
        message: 'Missing transaction reference',
      });
    }

    const result = await PaymentService.handleAppsNmobileCallback(callbackData);

    console.log('✅ Callback processed successfully:', result);

    return res.status(200).json({
      success: true,
      message: 'Callback received and processed',
      data: result,
    });

  } catch (error) {
    console.error('❌ AppsNmobile callback error:', error);
    
    return res.status(200).json({
      success: false,
      message: 'Callback received but processing failed',
      error: error.message,
    });
  }
}

/**
 * Verify AppsNmobile payment
 * @route GET /api/payments/appsnmobile/verify/:reference
 */
static async verifyAppsnmobile(req, res) {
  try {
    const { reference } = req.params;

    console.log('🔍 Manual USSD payment verification requested:', reference);

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Payment reference is required',
      });
    }

    const result = await PaymentService.verifyUSSDPayment(reference);

    return res.status(200).json({
      success: true,
      message: 'Payment verification completed',
      data: result,
    });

  } catch (error) {
    console.error('❌ USSD payment verification error:', error);
    
    return res.status(400).json({
      success: false,
      message: error.message || 'Payment verification failed',
    });
  }
}

/**
 * Test AppsNmobile configuration
 * @route POST /api/payments/appsnmobile/test
 */
static async testAppsnmobile(req, res) {
  try {
    const hasClientKey = !!process.env.APPSNMOBILE_CLIENT_KEY;
    const hasSecretKey = !!process.env.APPSNMOBILE_SECRET_KEY;
    const hasServiceId = !!process.env.APPSNMOBILE_SERVICE_ID;

    const isConfigured = hasClientKey && hasSecretKey && hasServiceId;

    return res.json({
      success: true,
      message: 'AppsNmobile configuration test',
      configuration: {
        clientKey: hasClientKey ? 'Configured ✓' : 'Missing ✗',
        secretKey: hasSecretKey ? 'Configured ✓' : 'Missing ✗',
        serviceId: hasServiceId ? 'Configured ✓' : 'Missing ✗',
        isReady: isConfigured,
      },
      instructions: !isConfigured ? 
        'Please set APPSNMOBILE_CLIENT_KEY, APPSNMOBILE_SECRET_KEY, and APPSNMOBILE_SERVICE_ID in your .env file' : 
        'AppsNmobile is properly configured!',
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Configuration test failed',
      error: error.message,
    });
  }
}

  /**
   * Paystack callback page
   * GET /api/payments/paystack/callback
   */
  static async paystackCallback(req, res) {
    try {
      const { reference, trxref } = req.query;
      
      if (!reference) {
        return res.send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Payment Failed</title>
              <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
                .error { color: #d32f2f; }
              </style>
            </head>
            <body>
              <h1 class="error">Payment Failed</h1>
              <p>No payment reference found.</p>
            </body>
          </html>
        `);
      }

      PaymentService.verifyPaystackPayment(reference).catch(err => {
        console.error('Background verification failed:', err);
      });

      return res.send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Payment Successful</title>
            <meta http-equiv="refresh" content="3;url=${process.env.FRONTEND_URL}/payment/verify?reference=${reference}">
            <style>
              body { 
                font-family: Arial, sans-serif; 
                text-align: center; 
                padding: 50px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
              }
              .success { 
                background: white;
                color: #333;
                padding: 40px;
                border-radius: 10px;
                max-width: 500px;
                margin: 0 auto;
                box-shadow: 0 10px 40px rgba(0,0,0,0.2);
              }
              .checkmark {
                font-size: 60px;
                color: #4caf50;
                margin-bottom: 20px;
              }
              .spinner {
                border: 3px solid #f3f3f3;
                border-top: 3px solid #667eea;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 20px auto;
              }
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            </style>
          </head>
          <body>
            <div class="success">
              <div class="checkmark">✓</div>
              <h1>Payment Successful!</h1>
              <p>Your vote has been recorded.</p>
              <p>Reference: <strong>${reference}</strong></p>
              <div class="spinner"></div>
              <p>Redirecting you back to the app...</p>
              <p><small>If not redirected, <a href="${process.env.FRONTEND_URL}/payment/verify?reference=${reference}">click here</a></small></p>
            </div>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Callback error:', error);
      return res.status(500).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Error</title>
          </head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h1 style="color: #d32f2f;">Something went wrong</h1>
            <p>Please contact support with reference: ${req.query.reference}</p>
          </body>
        </html>
      `);
    }
  }

  /**
   * Initialize Paystack payment
   * POST /api/payments/paystack/initialize
   */
  static async initializePaystack(req, res, next) {
    try {
      const { voteId, phoneNumber } = req.body;

      if (!voteId) {
        return ApiResponse.error(res, 400, 'voteId is required');
      }

      const result = await PaymentService.initializePaystackPayment(
        voteId,
        phoneNumber
      );

      return ApiResponse.success(
        res,
        200,
        'Payment initialized successfully',
        result
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Verify Paystack payment
   * GET /api/payments/paystack/verify/:reference
   */
  static async verifyPaystack(req, res, next) {
    try {
      const { reference } = req.params;

      const result = await PaymentService.verifyPaystackPayment(reference);

      return ApiResponse.success(res, 200, result.message, result.payment);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Paystack webhook
   * POST /api/payments/paystack/webhook
   */
  static async paystackWebhook(req, res) {
    try {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      const signature = req.headers['x-paystack-signature'];

      const computed = crypto
        .createHmac('sha512', secret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (computed !== signature) {
        return res.status(401).send('Invalid signature');
      }

      const event = req.body;

      // if (event?.event === 'charge.success') {
      //   const reference = event?.data?.reference;
      //   if (reference) {
      //     await PaymentService.verifyPaystackPayment(reference);
      //   }
      // }

      // return res.status(200).send('Webhook received');
      if (event?.event === 'charge.success') {
  const reference = event?.data?.reference;
  if (reference) {
    await PaymentService.verifyPaystackPayment(reference);
  }
}

if (event?.event === 'charge.failed') {
  const reference = event?.data?.reference;
  const reason = event?.data?.gateway_response || 'Charge failed';
  if (reference) {
    await PaymentService.handleFailedPayment(reference, reason);
  }
}

return res.status(200).send('Webhook received');
    } catch (error) {
      console.error('Webhook error:', error);
      return res.status(400).send('Webhook failed');
    }
  }

  /**
   * ============================================
   * ARKESEL USSD PAYMENT METHODS
   * ============================================
   */

  /**
   * Arkesel USSD callback/webhook - Main entry point for USSD sessions
   * POST /api/payments/arkesel/ussd-callback
   * 
   * This endpoint receives callbacks from Arkesel for USSD interactions
   */
  static async arkeselUSSDCallback(req, res) {
    try {
      console.log('📱 Arkesel USSD Request:', JSON.stringify(req.body, null, 2));

      const requestData = req.body;

      // Validate required fields
      if (!requestData.sessionID || !requestData.msisdn) {
        console.error('❌ Missing required fields:', requestData);
        return res.status(200).json({
          userID: requestData.userID || '',
          sessionID: requestData.sessionID || '',
          message: 'Invalid request. Please try again.',
          continueSession: false,
          msisdn: requestData.msisdn || ''
        });
      }

      // ✅ FIXED: Added await here!
      const response = await ArkeselService.processUSSDRequest(requestData);

      console.log('✅ USSD Response:', JSON.stringify(response, null, 2));

      // Return response to Arkesel
      return res.status(200).json(response);
    } catch (error) {
      console.error('❌ Arkesel USSD callback error:', error);
      console.error('❌ Error stack:', error.stack);
      
      // Always return a valid response to Arkesel
      return res.status(200).json({
        userID: req.body.userID || '',
        sessionID: req.body.sessionID || '',
        message: 'An error occurred. Please try again later.',
        continueSession: false,
        msisdn: req.body.msisdn || ''
      });
    }
  }

  /**
   * Initialize Arkesel USSD payment
   * POST /api/payments/arkesel/initialize
   */
  static async initializeArkesel(req, res, next) {
    try {
      const { voteId, phoneNumber } = req.body;

      if (!voteId || !phoneNumber) {
        return ApiResponse.error(res, 400, 'voteId and phoneNumber are required');
      }

      const result = await PaymentService.initializeArkeselPayment(
        voteId,
        phoneNumber
      );

      return ApiResponse.success(
        res,
        200,
        'USSD payment initialized successfully',
        result
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Verify Arkesel USSD payment
   * GET /api/payments/arkesel/verify/:reference
   */
  static async verifyArkesel(req, res, next) {
    try {
      const { reference } = req.params;

      const result = await PaymentService.verifyArkeselPayment(reference);

      return ApiResponse.success(res, 200, result.message, result.payment);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete Arkesel USSD payment
   * POST /api/payments/arkesel/complete
   */
  static async completeArkesel(req, res, next) {
    try {
      const { reference, transactionData } = req.body;

      if (!reference) {
        return ApiResponse.error(res, 400, 'reference is required');
      }

      const result = await PaymentService.completeArkeselPayment(
        reference,
        transactionData
      );

      return ApiResponse.success(
        res,
        200,
        'Payment completed successfully',
        result.payment
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get USSD shortcode
   * GET /api/payments/arkesel/shortcode
   */
  static async getArkeselShortcode(req, res) {
    try {
      const shortcode = ArkeselService.getShortcode();

      return ApiResponse.success(res, 200, 'USSD shortcode retrieved', {
        shortcode,
        instructions: `Dial ${shortcode} on your mobile phone to start voting`,
      });
    } catch (error) {
      return ApiResponse.error(res, 500, 'Failed to retrieve shortcode');
    }
  }

  /**
   * Arkesel callback page
   * GET /api/payments/arkesel/callback
   */
  static async arkeselCallback(req, res) {
    try {
      const { reference, status } = req.query;
      
      if (!reference) {
        return res.send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Payment Status</title>
              <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
                .info { color: #1976d2; }
              </style>
            </head>
            <body>
              <h1 class="info">USSD Payment</h1>
              <p>Please complete payment on your mobile phone.</p>
              <p>Dial <strong>${ArkeselService.getShortcode()}</strong></p>
            </body>
          </html>
        `);
      }

      PaymentService.verifyArkeselPayment(reference).catch(err => {
        console.error('Background verification failed:', err);
      });

      return res.send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Complete USSD Payment</title>
            <meta http-equiv="refresh" content="5;url=${process.env.FRONTEND_URL}/payment/verify?reference=${reference}">
            <style>
              body { 
                font-family: Arial, sans-serif; 
                text-align: center; 
                padding: 50px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
              }
              .instructions { 
                background: white;
                color: #333;
                padding: 40px;
                border-radius: 10px;
                max-width: 500px;
                margin: 0 auto;
                box-shadow: 0 10px 40px rgba(0,0,0,0.2);
              }
              .shortcode {
                font-size: 36px;
                color: #667eea;
                font-weight: bold;
                margin: 20px 0;
              }
              .spinner {
                border: 3px solid #f3f3f3;
                border-top: 3px solid #667eea;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 20px auto;
              }
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            </style>
          </head>
          <body>
            <div class="instructions">
              <h1>📱 Complete Payment via USSD</h1>
              <p>Dial this code on your mobile phone:</p>
              <div class="shortcode">${ArkeselService.getShortcode()}</div>
              <p>Reference: <strong>${reference}</strong></p>
              <div class="spinner"></div>
              <p>Checking payment status...</p>
              <p><small>You will be redirected automatically</small></p>
            </div>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Callback error:', error);
      return res.status(500).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Error</title>
          </head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h1 style="color: #d32f2f;">Something went wrong</h1>
            <p>Please contact support with reference: ${req.query.reference}</p>
          </body>
        </html>
      `);
    }
  }

  /**
   * Initialize Appsnmobile payment
   * POST /api/payments/appsnmobile/initialize
   */
  static async initializeAppsnmobile(req, res, next) {
    try {
      const { voteId, phoneNumber } = req.body;

      if (!voteId || !phoneNumber) {
        return ApiResponse.error(res, 400, 'voteId and phoneNumber are required');
      }

      const result = await PaymentService.initializeAppsnmobilePayment(
        voteId,
        phoneNumber
      );

      return ApiResponse.success(
        res,
        200,
        'Payment initiated successfully',
        result
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get payment by ID
   * GET /api/payments/:id
   */
  static async getPaymentById(req, res, next) {
    try {
      const payment = await PaymentService.getPaymentById(req.params.id);

      return ApiResponse.success(res, 200, 'Payment retrieved successfully', payment);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get payments for a contest
   * GET /api/payments/contest/:contestId
   */
  static async getContestPayments(req, res, next) {
    try {
      const filters = {
        page: req.query.page,
        pageSize: req.query.pageSize,
        status: req.query.status,
        method: req.query.method,
      };

      const result = await PaymentService.getContestPayments(
        req.params.contestId,
        req.user.id,
        req.user.role,
        filters
      );

      return ApiResponse.paginated(
        res,
        200,
        'Payments retrieved successfully',
        result.payments,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get payment statistics
   * GET /api/payments/contest/:contestId/stats
   */
  static async getPaymentStats(req, res, next) {
    try {
      const stats = await PaymentService.getPaymentStats(
        req.params.contestId,
        req.user.id,
        req.user.role
      );

      return ApiResponse.success(
        res,
        200,
        'Payment statistics retrieved successfully',
        stats
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = PaymentController;