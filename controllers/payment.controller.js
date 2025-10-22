const crypto = require('crypto');
const PaymentService = require('../services/payment.service');
const ApiResponse = require('../utils/response.util');

/**
 * Payment Controller
 */
class PaymentController {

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

    // Verify payment in background
    PaymentService.verifyPaystackPayment(reference).catch(err => {
      console.error('Background verification failed:', err);
    });

    // Show success page and redirect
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
  // static async initializePaystack(req, res, next) {
  //   try {
  //     const { voteId, email, phoneNumber } = req.body;

  //     if (!voteId || !email) {
  //       return ApiResponse.error(res, 400, 'voteId and email are required');
  //     }

  //     const result = await PaymentService.initializePaystackPayment(
  //       voteId,
  //       email,
  //       phoneNumber
  //     );

  //     return ApiResponse.success(
  //       res,
  //       200,
  //       'Payment initialized successfully',
  //       result
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }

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
  // static async paystackWebhook(req, res) {
  //   try {
  //     const event = req.body;

  //     // TODO: Verify webhook signature
      
  //     if (event.event === 'charge.success') {
  //       const { reference } = event.data;
  //       await PaymentService.verifyPaystackPayment(reference);
  //     }

  //     return res.status(200).send('Webhook received');
  //   } catch (error) {
  //     console.error('Webhook error:', error);
  //     return res.status(400).send('Webhook failed');
  //   }
  // }

   static async paystackWebhook(req, res) {
    try {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      const signature = req.headers['x-paystack-signature'];

      // req.body is a Buffer because we mounted express.raw()
      const computed = crypto
        .createHmac('sha512', secret)
        .update(req.body)
        .digest('hex');

      if (computed !== signature) {
        return res.status(401).send('Invalid signature');
      }

      const event = JSON.parse(req.body.toString());

      if (event?.event === 'charge.success') {
        const reference = event?.data?.reference;
        if (reference) {
          // idempotent in service (won’t double-apply)
          await PaymentService.verifyPaystackPayment(reference);
        }
      }

      return res.status(200).send('Webhook received');
    } catch (error) {
      console.error('Webhook error:', error);
      return res.status(400).send('Webhook failed');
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
  // static async getContestPayments(req, res, next) {
  //   try {
  //     const filters = {
  //       page: req.query.page,
  //       pageSize: req.query.pageSize,
  //       status: req.query.status,
  //       method: req.query.method,
  //     };

  //     const result = await PaymentService.getContestPayments(
  //       req.params.contestId,
  //       req.user.id,
  //       filters
  //     );

  //     return ApiResponse.paginated(
  //       res,
  //       200,
  //       'Payments retrieved successfully',
  //       result.payments,
  //       result.pagination
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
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
        req.user.role, // ✅ Pass user role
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
  // static async getPaymentStats(req, res, next) {
  //   try {
  //     const stats = await PaymentService.getPaymentStats(
  //       req.params.contestId,
  //       req.user.id
  //     );

  //     return ApiResponse.success(
  //       res,
  //       200,
  //       'Payment statistics retrieved successfully',
  //       stats
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  static async getPaymentStats(req, res, next) {
    try {
      const stats = await PaymentService.getPaymentStats(
        req.params.contestId,
        req.user.id,
        req.user.role // ✅ Pass user role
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