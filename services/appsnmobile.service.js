const axios = require('axios');
const crypto = require('crypto');
const { HttpsProxyAgent } = require('https-proxy-agent');

/**
 * AppsNmobile Orchard API Service
 * Handles Mobile Money payments for USSD voting
 * 
 * 🔥 DIAGNOSTIC VERSION - Added extensive logging
 */
class AppsNmobileService {
  constructor() {
    // Get credentials from environment
    this.clientKey = process.env.APPSNMOBILE_CLIENT_KEY;
    this.secretKey = process.env.APPSNMOBILE_SECRET_KEY;
    this.serviceId = process.env.APPSNMOBILE_SERVICE_ID;
    this.baseUrl = process.env.APPSNMOBILE_BASE_URL;
    this.callbackUrl = process.env.APPSNMOBILE_CALLBACK_URL;
    
    // Setup proxy for static IP
    this.proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    if (this.proxyUrl) {
      this.httpsAgent = new HttpsProxyAgent(this.proxyUrl);
    } else {
      console.warn('⚠️ No proxy configured - requests will use dynamic IP');
    }
    
    // Validate required credentials
    if (!this.clientKey || !this.secretKey || !this.serviceId) {
      console.warn('⚠️ AppsNmobile credentials not configured in environment variables');
    }
    
    // 🔍 DIAGNOSTIC: Log configuration (masked)
    console.log('📋 AppsNmobile Configuration:');
    console.log(`  - Client Key: ${this.clientKey ? this.clientKey.substring(0, 10) + '...' : 'MISSING'}`);
    console.log(`  - Service ID: ${this.serviceId || 'MISSING'}`);
    console.log(`  - Base URL: ${this.baseUrl || 'MISSING'}`);
    console.log(`  - Callback URL: ${this.callbackUrl || 'MISSING'}`);
    console.log(`  - Proxy: ${this.proxyUrl ? 'Enabled' : 'Disabled'}`);
  }

  /**
   * Generate HMAC signature for API authentication
   */
  generateSignature(payload) {
    const jsonPayload = JSON.stringify(payload);
    const hmac = crypto.createHmac('sha256', this.secretKey);
    hmac.update(jsonPayload);
    return hmac.digest('hex');
  }

  /**
   * Get current timestamp in required format (UTC)
   */
  getCurrentTimestamp() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const minutes = String(now.getUTCMinutes()).padStart(2, '0');
    const seconds = String(now.getUTCSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  /**
   * Format phone number for Ghana mobile networks
   */
  formatPhoneNumber(phoneNumber) {
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    if (cleaned.startsWith('0')) {
      return `233${cleaned.substring(1)}`;
    }
    
    if (cleaned.startsWith('233')) {
      return cleaned;
    }
    
    if (cleaned.startsWith('+233')) {
      return cleaned.substring(1);
    }
    
    return `233${cleaned}`;
  }

  /**
   * Detect mobile network from phone number
   */
  detectNetwork(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    const prefix = formatted.substring(3, 5);

    if (['24', '25', '54', '55', '59'].includes(prefix)) {
      return 'MTN';
    } else if (['20', '50'].includes(prefix)) {
      return 'VOD';
    } else if (['26', '27', '56', '57'].includes(prefix)) {
      return 'AIR';
    }

    return 'MTN'; // Default to MTN
  }

  /**
   * 🔥 DIAGNOSTIC VERSION: Initiate payment with extensive logging
   */
  async initiatePayment(paymentData) {
    const {
      phoneNumber,
      amount,
      reference,
      description = 'eBallot Voting',
    } = paymentData;

    try {
      console.log('💳 Initiating AppsNmobile payment...');
      console.log('📋 Payment Data Received:', {
        phoneNumber: phoneNumber,
        amount: amount,
        reference: reference,
        description: description,
      });
      
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const network = this.detectNetwork(phoneNumber);
      
      console.log(`📱 Formatted Phone: ${formattedPhone}, Network: ${network}`);

      // Validate phone number format
      if (formattedPhone.length !== 12) {
        throw new Error(`Invalid phone number format: ${formattedPhone} (length: ${formattedPhone.length})`);
      }

      // Validate network-specific prefixes
      const prefix = formattedPhone.substring(3, 5);
      if (network === 'MTN' && !['24', '25', '54', '55', '59'].includes(prefix)) {
        throw new Error('Invalid MTN number prefix');
      }
      
      console.log('✅ Phone number validation passed');

      // 🔍 CRITICAL: Build payload with exact AppsNmobile specs
      const timestamp = this.getCurrentTimestamp();
      
      const payload = {
        customer_number: formattedPhone,
        amount: parseFloat(amount).toFixed(2),
        exttrid: reference,
        reference: description.substring(0, 10),
        nw: network,
        trans_type: 'CTM', // Customer-to-Merchant
        callback_url: this.callbackUrl,
        service_id: parseInt(this.serviceId),
        ts: timestamp,
        nickname: 'eBallot',
      };

      console.log('📦 Request Payload:', JSON.stringify(payload, null, 2));

      const signature = this.generateSignature(payload);
      console.log('🔐 HMAC Signature Generated:', signature.substring(0, 20) + '...');

      // Configure axios
      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: network === 'MTN' ? 45000 : 30000,
      };

      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
        console.log('🔒 Using static IP proxy');
      }

      const fullUrl = `${this.baseUrl}/sendRequest`;
      console.log('🌐 API Endpoint:', fullUrl);
      console.log('📤 Sending request to AppsNmobile API...');
      console.log('⏰ Request timestamp:', new Date().toISOString());

      const response = await axios.post(fullUrl, payload, axiosConfig);

      console.log('✅ Payment initiated successfully');
      console.log('📥 Full API Response:', JSON.stringify(response.data, null, 2));
      console.log('⏰ Response received at:', new Date().toISOString());

      const respCode = response.data.resp_code;
      const respDesc = response.data.resp_desc;
      
      console.log(`📊 Response Code: ${respCode}, Description: ${respDesc}`);
      
      if (respCode === '015') {
        let message;
        
        if (network === 'MTN') {
          message = '⚠️ MTN USERS: Payment prompt should appear on your screen. If not, dial *170# to approve.';
        } else if (network === 'VOD') {
          message = '✅ Payment prompt sent! Check your Vodafone Cash phone for approval.';
        } else {
          message = '✅ Payment prompt sent! Check your phone for approval.';
        }
        
        return {
          success: true,
          message: message,
          transactionRef: reference,
          respCode: respCode,
          respDesc: respDesc,
          network: network,
          phoneNumber: formattedPhone,
          userInstruction: network === 'MTN' 
            ? 'Payment prompt should appear on screen. Enter your MoMo PIN to approve.'
            : 'Check your phone and enter your MoMo PIN to approve payment',
          apiResponse: response.data, // 🔍 DIAGNOSTIC: Include full response
        };
      } else {
        console.error('❌ Payment initiation failed with code:', respCode);
        return {
          success: false,
          message: respDesc || 'Payment initiation failed',
          transactionRef: reference,
          respCode: respCode,
          respDesc: respDesc,
          apiResponse: response.data,
        };
      }

    } catch (error) {
      console.error('❌ AppsNmobile payment error:');
      console.error('Error Type:', error.name);
      console.error('Error Message:', error.message);
      
      if (error.response) {
        console.error('API Response Status:', error.response.status);
        console.error('API Response Data:', JSON.stringify(error.response.data, null, 2));
        console.error('API Response Headers:', error.response.headers);
      }
      
      if (error.request) {
        console.error('Request Config:', {
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers,
        });
      }
      
      throw new Error(
        error.response?.data?.resp_desc || 
        error.response?.data?.message || 
        error.message || 
        'Payment initiation failed'
      );
    }
  }

  async checkTransactionStatus(transactionRef) {
    try {
      console.log('🔍 Checking transaction status for:', transactionRef);

      const payload = {
        exttrid: transactionRef,
        service_id: parseInt(this.serviceId),
        trans_type: 'TSC',
      };

      console.log('📦 Status Check Payload:', JSON.stringify(payload, null, 2));

      const signature = this.generateSignature(payload);

      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      };

      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      const response = await axios.post(
        `${this.baseUrl}/sendRequest`,
        payload,
        axiosConfig
      );

      console.log('📥 Transaction status response:', JSON.stringify(response.data, null, 2));

      return {
        success: true,
        status: response.data.trans_status,
        transactionId: response.data.trans_id,
        transactionRef: response.data.trans_ref,
        data: response.data,
      };

    } catch (error) {
      console.error('❌ Status check error:', error.response?.data || error.message);
      
      throw new Error(
        error.response?.data?.resp_desc || 
        error.message || 
        'Failed to check transaction status'
      );
    }
  }

  processCallback(callbackData) {
    try {
      console.log('📥 Processing AppsNmobile callback:', JSON.stringify(callbackData, null, 2));

      const {
        trans_id,
        trans_ref,
        exttrid,
        trans_status,
        trans_desc,
        amount,
        customer_number,
        nw,
      } = callbackData;

      // Check if payment was successful
      const isSuccess = trans_status?.startsWith('000');
      
      console.log(`📊 Callback Analysis:
        - Transaction ID: ${trans_id}
        - Status: ${trans_status}
        - Success: ${isSuccess}
        - Description: ${trans_desc}
      `);

      return {
        success: isSuccess,
        transactionId: trans_id,
        transactionRef: trans_ref || exttrid,
        status: trans_status,
        description: trans_desc,
        amount: amount,
        phoneNumber: customer_number,
        network: nw,
        rawData: callbackData,
      };

    } catch (error) {
      console.error('❌ Callback processing error:', error);
      throw new Error('Failed to process callback');
    }
  }

  async sendSMS(phoneNumber, message) {
    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      const payload = {
        recipient_number: formattedPhone,
        msg_body: message.substring(0, 160),
        unique_id: `SMS-${Date.now()}`,
        sender_id: 'eBallot',
        trans_type: 'SMS',
        msg_type: 'T',
        service_id: parseInt(this.serviceId),
      };

      const signature = this.generateSignature(payload);

      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      };

      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      const response = await axios.post(
        `${this.baseUrl}/sendRequest`,
        payload,
        axiosConfig
      );

      console.log('✅ SMS sent successfully:', response.data);
      return response.data;

    } catch (error) {
      console.error('❌ SMS send error:', error.response?.data || error.message);
      throw error;
    }
  }

  async checkBalance() {
    try {
      const payload = {
        service_id: parseInt(this.serviceId),
        trans_type: 'BLC',
        ts: this.getCurrentTimestamp(),
      };

      const signature = this.generateSignature(payload);

      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      };

      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      const response = await axios.post(
        `${this.baseUrl}/sendRequest`,
        payload,
        axiosConfig
      );

      return response.data;

    } catch (error) {
      console.error('❌ Balance check error:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = new AppsNmobileService();