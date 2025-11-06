// const axios = require('axios');
// const crypto = require('crypto');
// const { HttpsProxyAgent } = require('https-proxy-agent');

// /**
//  * AppsNmobile Orchard API Service
//  * Handles Mobile Money payments for USSD voting
//  * API Documentation: https://docs.anmgw.com
//  */
// class AppsNmobileService {
//   constructor() {
//     // Get credentials from environment
//     this.clientKey = process.env.APPSNMOBILE_CLIENT_KEY;
//     this.secretKey = process.env.APPSNMOBILE_SECRET_KEY;
//     this.serviceId = process.env.APPSNMOBILE_SERVICE_ID;
//     this.baseUrl = process.env.APPSNMOBILE_BASE_URL || 'https://orchard-api.anmgw.com';
//     this.callbackUrl = process.env.APPSNMOBILE_CALLBACK_URL || 'https://eballotbox-c142e23c6a80.herokuapp.com/api/payments/appsnmobile/callback';
    
//     // ✨ ADD THESE LINES: Setup proxy for static IP
//     this.proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
//     if (this.proxyUrl) {
//       this.httpsAgent = new HttpsProxyAgent(this.proxyUrl);
//       console.log('✅ Using QuotaGuard Static proxy for AppsNmobile requests');
//       console.log('📍 Static IP: 34.226.234.116');
//     } else {
//       console.warn('⚠️ No proxy configured - requests will use dynamic IP');
//     }
    
//     // Validate required credentials
//     if (!this.clientKey || !this.secretKey || !this.serviceId) {
//       console.warn('⚠️ AppsNmobile credentials not configured in environment variables');
//     }
//   }

//   /**
//    * Generate HMAC signature for API authentication
//    * @param {Object} payload - Request payload
//    * @returns {String} - HMAC signature
//    */
//   generateSignature(payload) {
//     const jsonPayload = JSON.stringify(payload);
//     const hmac = crypto.createHmac('sha256', this.secretKey);
//     hmac.update(jsonPayload);
//     return hmac.digest('hex');
//   }

//   /**
//    * Get current timestamp in required format (UTC)
//    * @returns {String} - Formatted timestamp (YYYY-MM-DD HH:MI:SS)
//    */
//   getCurrentTimestamp() {
//     const now = new Date();
//     const year = now.getUTCFullYear();
//     const month = String(now.getUTCMonth() + 1).padStart(2, '0');
//     const day = String(now.getUTCDate()).padStart(2, '0');
//     const hours = String(now.getUTCHours()).padStart(2, '0');
//     const minutes = String(now.getUTCMinutes()).padStart(2, '0');
//     const seconds = String(now.getUTCSeconds()).padStart(2, '0');
    
//     return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
//   }

//   /**
//    * Format phone number for Ghana mobile networks
//    * @param {String} phoneNumber - Phone number to format
//    * @returns {String} - Formatted phone number (233XXXXXXXXX)
//    */
//   formatPhoneNumber(phoneNumber) {
//     const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
//     if (cleaned.startsWith('0')) {
//       return `233${cleaned.substring(1)}`;
//     }
    
//     if (cleaned.startsWith('233')) {
//       return cleaned;
//     }
    
//     if (cleaned.startsWith('+233')) {
//       return cleaned.substring(1);
//     }
    
//     return `233${cleaned}`;
//   }

//   /**
//    * Detect mobile network from phone number
//    * @param {String} phoneNumber - Phone number
//    * @returns {String} - Network code (MTN, VOD, AIR)
//    */
//   detectNetwork(phoneNumber) {
//     const formatted = this.formatPhoneNumber(phoneNumber);
//     const prefix = formatted.substring(3, 5);

//     if (['24', '25', '54', '55', '59'].includes(prefix)) {
//       return 'MTN';
//     } else if (['20', '50'].includes(prefix)) {
//       return 'VOD';
//     } else if (['26', '27', '56', '57'].includes(prefix)) {
//       return 'AIR';
//     }

//     return 'MTN'; // Default to MTN
//   }

//   /**
//    * Initiate payment request to customer's mobile money wallet
//    * This sends a payment prompt to the customer's phone for approval
//    * @param {Object} paymentData - Payment details
//    * @returns {Object} - Payment initiation response
//    */
//   // async initiatePayment(paymentData) {
//   //   const {
//   //     phoneNumber,
//   //     amount,
//   //     reference,
//   //     description = 'eBallot Voting',
//   //   } = paymentData;

//   //   try {
//   //     console.log('💳 Initiating AppsNmobile payment...');
      
//   //     // Format phone number and detect network
//   //     const formattedPhone = this.formatPhoneNumber(phoneNumber);
//   //     const network = this.detectNetwork(phoneNumber);
      
//   //     console.log(`📱 Phone: ${formattedPhone}, Network: ${network}`);

//   //     // Prepare request payload
//   //     const payload = {
//   //       customer_number: formattedPhone,
//   //       amount: parseFloat(amount).toFixed(2),
//   //       exttrid: reference,
//   //       reference: description.substring(0, 10), // Max 10 chars for USSD prompt
//   //       nw: network,
//   //       trans_type: 'CTM', // Customer To Merchant (debit customer wallet)
//   //       callback_url: this.callbackUrl,
//   //       service_id: parseInt(this.serviceId),
//   //       ts: this.getCurrentTimestamp(),
//   //       nickname: 'eBallot', // Shows on USSD prompt for AirtelTigo
//   //     };

//   //     // Generate signature
//   //     const signature = this.generateSignature(payload);

//   //     // ✨ UPDATED: Configure axios with proxy support
//   //     const axiosConfig = {
//   //       headers: {
//   //         'Authorization': `${this.clientKey}:${signature}`,
//   //         'Content-Type': 'application/json',
//   //       },
//   //       timeout: 30000, // 30 second timeout
//   //     };

//   //     // Use proxy if available
//   //     if (this.httpsAgent) {
//   //       axiosConfig.httpsAgent = this.httpsAgent;
//   //       console.log('🔒 Using static IP proxy for this request');
//   //     }

//   //     // Make API request
//   //     const response = await axios.post(
//   //       `${this.baseUrl}/sendRequest`,
//   //       payload,
//   //       axiosConfig
//   //     );

//   //     console.log('✅ Payment initiated successfully');
//   //     console.log('Response:', response.data);

//   //     // Check response code
//   //     const respCode = response.data.resp_code;
      
//   //     if (respCode === '015') {
//   //       // Request successfully received for processing
//   //       return {
//   //         success: true,
//   //         message: 'Payment request sent to customer',
//   //         transactionRef: reference,
//   //         respCode: respCode,
//   //         respDesc: response.data.resp_desc,
//   //         network: network,
//   //         phoneNumber: formattedPhone,
//   //       };
//   //     } else {
//   //       // Other response codes
//   //       return {
//   //         success: false,
//   //         message: response.data.resp_desc || 'Payment initiation failed',
//   //         transactionRef: reference,
//   //         respCode: respCode,
//   //         respDesc: response.data.resp_desc,
//   //       };
//   //     }

//   //   } catch (error) {
//   //     console.error('❌ AppsNmobile payment error:', error.response?.data || error.message);
      
//   //     throw new Error(
//   //       error.response?.data?.resp_desc || 
//   //       error.response?.data?.message || 
//   //       error.message || 
//   //       'Payment initiation failed'
//   //     );
//   //   }
//   // }

//   async initiatePayment(paymentData) {
//   const {
//     phoneNumber,
//     amount,
//     reference,
//     description = 'eBallot Voting',
//   } = paymentData;

//   try {
//     console.log('💳 Initiating AppsNmobile payment...');
    

//     const formattedPhone = this.formatPhoneNumber(phoneNumber);
//     const network = this.detectNetwork(phoneNumber);
    
//     console.log(`📱 Phone: ${formattedPhone}, Network: ${network}`);

  
//     if (network === 'MTN') {
//       console.log('⚠️ MTN payment - checking for common issues...');
      
      
//       if (formattedPhone.length !== 12) {
//         throw new Error('Invalid MTN phone number format');
//       }
      
//       // MTN has specific prefixes
//       const mtnPrefix = formattedPhone.substring(3, 5);
//       if (!['24', '25', '54', '55', '59'].includes(mtnPrefix)) {
//         throw new Error('Invalid MTN number prefix');
//       }
      
//       console.log('✅ MTN number validation passed');
//     }

//     // Prepare request payload
//     const payload = {
//       customer_number: formattedPhone,
//       amount: parseFloat(amount).toFixed(2),
//       exttrid: reference,
//       reference: description.substring(0, 10),
//       nw: network,
//       trans_type: 'CTM',
//       callback_url: this.callbackUrl,
//       service_id: parseInt(this.serviceId),
//       ts: this.getCurrentTimestamp(),
//       nickname: 'eBallot',
//     };

//     const signature = this.generateSignature(payload);

//     // Configure axios with proxy support
//     const axiosConfig = {
//       headers: {
//         'Authorization': `${this.clientKey}:${signature}`,
//         'Content-Type': 'application/json',
//       },
//       // timeout: network === 'MTN' ? 45000 : 30000, // Longer timeout for MTN - godfrey
//     };

//     // Use proxy if available
//     if (this.httpsAgent) {
//       axiosConfig.httpsAgent = this.httpsAgent;
//       console.log('🔒 Using static IP proxy for this request');
//     }

//     // Make API request
//     const response = await axios.post(
//       `${this.baseUrl}/sendRequest`,
//       payload,
//       axiosConfig
//     );

//     console.log('✅ Payment initiated successfully');
//     console.log('Response:', response.data);

//     // Check response code
//     const respCode = response.data.resp_code;
    
//     if (respCode === '015') {
//       // ✨ ADD MTN-specific message
//       const message = network === 'MTN' 
//         ? 'Payment request sent. MTN users: Check your phone or dial *170# to approve.'
//         : 'Payment request sent to customer';
      
//       return {
//         success: true,
//         message: message,
//         transactionRef: reference,
//         respCode: respCode,
//         respDesc: response.data.resp_desc,
//         network: network,
//         phoneNumber: formattedPhone,
//       };
//     } else {
//       return {
//         success: false,
//         message: response.data.resp_desc || 'Payment initiation failed',
//         transactionRef: reference,
//         respCode: respCode,
//         respDesc: response.data.resp_desc,
//       };
//     }

//   } catch (error) {
//     console.error('❌ AppsNmobile payment error:', error.response?.data || error.message);
    
//     throw new Error(
//       error.response?.data?.resp_desc || 
//       error.response?.data?.message || 
//       error.message || 
//       'Payment initiation failed'
//     );
//   }
// }

//   /**
//    * Check transaction status
//    * Use this to verify payment status if callback wasn't received
//    * @param {String} transactionRef - External transaction reference (exttrid)
//    * @returns {Object} - Transaction status
//    */
//   async checkTransactionStatus(transactionRef) {
//     try {
//       console.log('🔍 Checking transaction status for:', transactionRef);

//       // Prepare request payload
//       const payload = {
//         exttrid: transactionRef,
//         service_id: parseInt(this.serviceId),
//         trans_type: 'TSC', // Transaction Status Check
//       };

//       // Generate signature
//       const signature = this.generateSignature(payload);

//       // ✨ UPDATED: Configure axios with proxy support
//       const axiosConfig = {
//         headers: {
//           'Authorization': `${this.clientKey}:${signature}`,
//           'Content-Type': 'application/json',
//         },
//         timeout: 15000, // 15 second timeout
//       };

//       // Use proxy if available
//       if (this.httpsAgent) {
//         axiosConfig.httpsAgent = this.httpsAgent;
//       }

//       // Make API request
//       const response = await axios.post(
//         `${this.baseUrl}/sendRequest`,
//         payload,
//         axiosConfig
//       );

//       console.log('Transaction status response:', response.data);

//       return {
//         success: true,
//         status: response.data.trans_status,
//         transactionId: response.data.trans_id,
//         transactionRef: response.data.trans_ref,
//         data: response.data,
//       };

//     } catch (error) {
//       console.error('❌ Status check error:', error.response?.data || error.message);
      
//       throw new Error(
//         error.response?.data?.resp_desc || 
//         error.message || 
//         'Failed to check transaction status'
//       );
//     }
//   }

//   /**
//    * Process callback from AppsNmobile Orchard API
//    * Called when payment status is received
//    * @param {Object} callbackData - Callback payload from Orchard
//    * @returns {Object} - Processed callback result
//    */
//   processCallback(callbackData) {
//     try {
//       console.log('📥 Processing AppsNmobile callback:', callbackData);

//       const {
//         trans_id,
//         trans_ref,
//         exttrid,
//         trans_status,
//         trans_desc,
//         amount,
//         customer_number,
//         nw,
//       } = callbackData;

//       // Check if payment was successful
//       // Status code "000" means success
//       const isSuccess = trans_status?.startsWith('000');

//       return {
//         success: isSuccess,
//         transactionId: trans_id,
//         transactionRef: trans_ref || exttrid,
//         status: trans_status,
//         description: trans_desc,
//         amount: amount,
//         phoneNumber: customer_number,
//         network: nw,
//         rawData: callbackData,
//       };

//     } catch (error) {
//       console.error('❌ Callback processing error:', error);
//       throw new Error('Failed to process callback');
//     }
//   }

//   /**
//    * Send SMS via Orchard (optional feature)
//    * @param {String} phoneNumber - Recipient phone number
//    * @param {String} message - SMS message (max 160 chars)
//    * @returns {Object} - SMS send result
//    */
//   async sendSMS(phoneNumber, message) {
//     try {
//       const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
//       // Prepare request payload
//       const payload = {
//         recipient_number: formattedPhone,
//         msg_body: message.substring(0, 160), // Max 160 chars
//         unique_id: `SMS-${Date.now()}`,
//         sender_id: 'eBallot',
//         trans_type: 'SMS',
//         msg_type: 'T', // Text message
//         service_id: parseInt(this.serviceId),
//       };

//       // Generate signature
//       const signature = this.generateSignature(payload);

//       // ✨ UPDATED: Configure axios with proxy support
//       const axiosConfig = {
//         headers: {
//           'Authorization': `${this.clientKey}:${signature}`,
//           'Content-Type': 'application/json',
//         },
//         timeout: 15000,
//       };

//       // Use proxy if available
//       if (this.httpsAgent) {
//         axiosConfig.httpsAgent = this.httpsAgent;
//       }

//       // Make API request
//       const response = await axios.post(
//         `${this.baseUrl}/sendRequest`,
//         payload,
//         axiosConfig
//       );

//       console.log('✅ SMS sent successfully:', response.data);
//       return response.data;

//     } catch (error) {
//       console.error('❌ SMS send error:', error.response?.data || error.message);
//       throw error;
//     }
//   }

//   /**
//    * Check account balance
//    * @returns {Object} - Balance information
//    */
//   async checkBalance() {
//     try {
//       const payload = {
//         service_id: parseInt(this.serviceId),
//         trans_type: 'BLC', // Balance Check
//         ts: this.getCurrentTimestamp(),
//       };

//       const signature = this.generateSignature(payload);

//       // ✨ UPDATED: Configure axios with proxy support
//       const axiosConfig = {
//         headers: {
//           'Authorization': `${this.clientKey}:${signature}`,
//           'Content-Type': 'application/json',
//         },
//         timeout: 15000,
//       };

//       // Use proxy if available
//       if (this.httpsAgent) {
//         axiosConfig.httpsAgent = this.httpsAgent;
//       }

//       const response = await axios.post(
//         `${this.baseUrl}/sendRequest`,
//         payload,
//         axiosConfig
//       );

//       return response.data;

//     } catch (error) {
//       console.error('❌ Balance check error:', error.response?.data || error.message);
//       throw error;
//     }
//   }
// }

// module.exports = new AppsNmobileService();

const axios = require('axios');
const crypto = require('crypto');
const { HttpsProxyAgent } = require('https-proxy-agent');

/**
 * AppsNmobile Orchard API Service
 * Handles Mobile Money payments for USSD voting
 * API Documentation: https://docs.anmgw.com
 * 
 * 🆕 MTN SPECIAL HANDLING:
 * - MTN doesn't send automatic prompts (users must dial *170#)
 * - MTN has system throttling/downgrade issues
 * - Solution: Add 3-5 second delay before MTN payment requests
 */
class AppsNmobileService {
  constructor() {
    // Get credentials from environment
    this.clientKey = process.env.APPSNMOBILE_CLIENT_KEY;
    this.secretKey = process.env.APPSNMOBILE_SECRET_KEY;
    this.serviceId = process.env.APPSNMOBILE_SERVICE_ID;
    this.baseUrl = process.env.APPSNMOBILE_BASE_URL || 'https://orchard-api.anmgw.com';
    this.callbackUrl = process.env.APPSNMOBILE_CALLBACK_URL || 'https://eballotbox-c142e23c6a80.herokuapp.com/api/payments/appsnmobile/callback';
    
    // Setup proxy for static IP
    this.proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    if (this.proxyUrl) {
      this.httpsAgent = new HttpsProxyAgent(this.proxyUrl);
      console.log('✅ Using QuotaGuard Static proxy for AppsNmobile requests');
      console.log('📍 Static IP: 34.226.234.116');
    } else {
      console.warn('⚠️ No proxy configured - requests will use dynamic IP');
    }
    
    // Validate required credentials
    if (!this.clientKey || !this.secretKey || !this.serviceId) {
      console.warn('⚠️ AppsNmobile credentials not configured in environment variables');
    }
  }

  /**
   * Generate HMAC signature for API authentication
   * @param {Object} payload - Request payload
   * @returns {String} - HMAC signature
   */
  generateSignature(payload) {
    const jsonPayload = JSON.stringify(payload);
    const hmac = crypto.createHmac('sha256', this.secretKey);
    hmac.update(jsonPayload);
    return hmac.digest('hex');
  }

  /**
   * Get current timestamp in required format (UTC)
   * @returns {String} - Formatted timestamp (YYYY-MM-DD HH:MI:SS)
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
   * @param {String} phoneNumber - Phone number to format
   * @returns {String} - Formatted phone number (233XXXXXXXXX)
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
   * @param {String} phoneNumber - Phone number
   * @returns {String} - Network code (MTN, VOD, AIR)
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
   * 🆕 UPDATED: Initiate payment request to customer's mobile money wallet
   * Now includes MTN-specific delay to prevent system throttling
   * 
   * @param {Object} paymentData - Payment details
   * @returns {Object} - Payment initiation response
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
      
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const network = this.detectNetwork(phoneNumber);
      
      console.log(`📱 Phone: ${formattedPhone}, Network: ${network}`);

      // 🆕 MTN SPECIAL HANDLING
      if (network === 'MTN') {
        console.log('⚠️ MTN payment detected - applying special handling...');
        
        // Validate MTN number format
        if (formattedPhone.length !== 12) {
          throw new Error('Invalid MTN phone number format');
        }
        
        // Verify MTN prefixes
        const mtnPrefix = formattedPhone.substring(3, 5);
        if (!['24', '25', '54', '55', '59'].includes(mtnPrefix)) {
          throw new Error('Invalid MTN number prefix');
        }
        
        console.log('✅ MTN number validation passed');
        
        // 🔥 MTN DELAY: Random 3-5 seconds to prevent throttling
        const delay = 3000 + Math.floor(Math.random() * 2000); // 3000-5000ms
        console.log(`⏳ Applying ${delay}ms delay for MTN system compatibility...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        console.log('✅ Delay completed, proceeding with payment...');
      }

      // Prepare request payload
      const payload = {
        customer_number: formattedPhone,
        amount: parseFloat(amount).toFixed(2),
        exttrid: reference,
        reference: description.substring(0, 10),
        nw: network,
        trans_type: 'CTM',
        callback_url: this.callbackUrl,
        service_id: parseInt(this.serviceId),
        ts: this.getCurrentTimestamp(),
        nickname: 'eBallot',
      };

      const signature = this.generateSignature(payload);

      // Configure axios with proxy support
      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: network === 'MTN' ? 45000 : 30000, // Longer timeout for MTN
      };

      // Use proxy if available
      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
        console.log('🔒 Using static IP proxy for this request');
      }

      // Make API request
      const response = await axios.post(
        `${this.baseUrl}/sendRequest`,
        payload,
        axiosConfig
      );

      console.log('✅ Payment initiated successfully');
      console.log('Response:', response.data);

      // Check response code
      const respCode = response.data.resp_code;
      
      if (respCode === '015') {
        // 🆕 Network-specific user instructions
        let message;
        
        if (network === 'MTN') {
          message = '⚠️ MTN USERS: Please dial *170# on your phone and approve the pending payment request.';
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
          respDesc: response.data.resp_desc,
          network: network,
          phoneNumber: formattedPhone,
          // 🆕 Add user instructions
          userInstruction: network === 'MTN' 
            ? 'Dial *170# and enter your MoMo PIN to approve payment'
            : 'Check your phone and enter your MoMo PIN to approve payment',
        };
      } else {
        return {
          success: false,
          message: response.data.resp_desc || 'Payment initiation failed',
          transactionRef: reference,
          respCode: respCode,
          respDesc: response.data.resp_desc,
        };
      }

    } catch (error) {
      console.error('❌ AppsNmobile payment error:', error.response?.data || error.message);
      
      throw new Error(
        error.response?.data?.resp_desc || 
        error.response?.data?.message || 
        error.message || 
        'Payment initiation failed'
      );
    }
  }

  /**
   * Check transaction status
   * Use this to verify payment status if callback wasn't received
   * @param {String} transactionRef - External transaction reference (exttrid)
   * @returns {Object} - Transaction status
   */
  async checkTransactionStatus(transactionRef) {
    try {
      console.log('🔍 Checking transaction status for:', transactionRef);

      // Prepare request payload
      const payload = {
        exttrid: transactionRef,
        service_id: parseInt(this.serviceId),
        trans_type: 'TSC', // Transaction Status Check
      };

      // Generate signature
      const signature = this.generateSignature(payload);

      // Configure axios with proxy support
      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000, // 15 second timeout
      };

      // Use proxy if available
      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      // Make API request
      const response = await axios.post(
        `${this.baseUrl}/sendRequest`,
        payload,
        axiosConfig
      );

      console.log('Transaction status response:', response.data);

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

  /**
   * Process callback from AppsNmobile Orchard API
   * Called when payment status is received
   * @param {Object} callbackData - Callback payload from Orchard
   * @returns {Object} - Processed callback result
   */
  processCallback(callbackData) {
    try {
      console.log('📥 Processing AppsNmobile callback:', callbackData);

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
      // Status code "000" means success
      const isSuccess = trans_status?.startsWith('000');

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

  /**
   * Send SMS via Orchard (optional feature)
   * @param {String} phoneNumber - Recipient phone number
   * @param {String} message - SMS message (max 160 chars)
   * @returns {Object} - SMS send result
   */
  async sendSMS(phoneNumber, message) {
    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Prepare request payload
      const payload = {
        recipient_number: formattedPhone,
        msg_body: message.substring(0, 160), // Max 160 chars
        unique_id: `SMS-${Date.now()}`,
        sender_id: 'eBallot',
        trans_type: 'SMS',
        msg_type: 'T', // Text message
        service_id: parseInt(this.serviceId),
      };

      // Generate signature
      const signature = this.generateSignature(payload);

      // Configure axios with proxy support
      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      };

      // Use proxy if available
      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      // Make API request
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

  /**
   * Check account balance
   * @returns {Object} - Balance information
   */
  async checkBalance() {
    try {
      const payload = {
        service_id: parseInt(this.serviceId),
        trans_type: 'BLC', // Balance Check
        ts: this.getCurrentTimestamp(),
      };

      const signature = this.generateSignature(payload);

      // Configure axios with proxy support
      const axiosConfig = {
        headers: {
          'Authorization': `${this.clientKey}:${signature}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      };

      // Use proxy if available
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