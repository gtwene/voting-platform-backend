// ============================================
// controllers/webhook.controller.js
// Webhook Controller
// ============================================

const paymentService = require('../services/payment.service');

class WebhookController {
  async paystackWebhook(req, res) {
    try {
      // Get signature from headers
      const signature = req.headers['x-paystack-signature'];
      
      if (!signature) {
        console.error('Webhook error: No signature provided');
        return res.status(400).json({
          success: false,
          message: 'No signature provided',
        });
      }

      // Verify webhook signature using raw body
      const rawBody = req.rawBody || JSON.stringify(req.body);
      const isValid = paymentService.verifyWebhookSignature(rawBody, signature);
      
      if (!isValid) {
        console.error('Webhook error: Invalid signature');
        return res.status(400).json({
          success: false,
          message: 'Invalid signature',
        });
      }

      console.log('✅ Webhook signature verified');
      console.log('📦 Webhook event:', req.body.event);
      console.log('📄 Webhook data:', JSON.stringify(req.body.data, null, 2));

      // Process the webhook
      const result = await paymentService.handlePaystackWebhook(req.body);

      res.status(200).json(result);
    } catch (error) {
      console.error('❌ Webhook processing error:', error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new WebhookController();