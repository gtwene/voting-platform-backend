const crypto = require('crypto');
const PaymentService = require('../services/payment.service');
const ApiResponse = require('../utils/response.util');

/**
 * Payment Controller
 */
class PaymentController {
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