// ============================================
// routes/webhook.routes.js
// Webhook Routes
// ============================================
const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');

// Paystack webhook endpoint
// This will be accessible at /api/v1/webhooks/paystack
router.post('/paystack', webhookController.paystackWebhook);

module.exports = router;