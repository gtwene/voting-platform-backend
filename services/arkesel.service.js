const axios = require('axios');

/**
 * Arkesel USSD Service
 * Handles USSD voting and payment integration
 * API Documentation: https://developers.arkesel.com
 */
class ArkeselService {
  constructor() {
    this.apiKey = process.env.ARKESEL_API_KEY || 'ZmZpakpWQllTbE9FdkpTbE5pQlc';
    this.shortcode = process.env.ARKESEL_SHORTCODE || '*928*928#';
    this.baseUrl = 'https://sms.arkesel.com/api/v2';
  }

  /**
   * Send USSD menu to user
   * @param {Object} menuData - Menu configuration
   * @returns {Promise<Object>} - USSD response
   */
  async sendUSSDMenu(menuData) {
    const { sessionId, phoneNumber, menu, action } = menuData;

    try {
      const response = await axios.post(
        `${this.baseUrl}/ussd/send`,
        {
          session_id: sessionId,
          phone_number: phoneNumber,
          menu_text: menu,
          action: action || 'continue', // continue or end
        },
        {
          headers: {
            'api-key': this.apiKey,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Arkesel USSD Error:', error.response?.data || error.message);
      throw new Error('Failed to send USSD menu');
    }
  }

  /**
   * Process USSD callback from Arkesel
   * @param {Object} callbackData - Callback data from Arkesel
   * @returns {Object} - Processed USSD response
   */
  processUSSDCallback(callbackData) {
    const {
      session_id,
      phone_number,
      message,
      type, // 'initiate', 'response', or 'timeout'
      network,
    } = callbackData;

    return {
      sessionId: session_id,
      phoneNumber: phone_number,
      userInput: message,
      type: type,
      network: network,
    };
  }

  /**
   * Send SMS notification via Arkesel
   * @param {String} phoneNumber - Phone number
   * @param {String} message - SMS message
   * @returns {Promise<Object>} - SMS response
   */
  async sendSMS(phoneNumber, message) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/sms/send`,
        {
          sender: 'eBallot',
          recipients: [this.formatPhoneNumber(phoneNumber)],
          message: message,
        },
        {
          headers: {
            'api-key': this.apiKey,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Arkesel SMS Error:', error.response?.data || error.message);
      throw new Error('Failed to send SMS');
    }
  }

  /**
   * Format phone number for Arkesel (international format)
   * @param {String} phoneNumber - Phone number
   * @returns {String} - Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    // Convert to international format (233XXXXXXXXX)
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
   * @returns {String} - Network name
   */
  detectNetwork(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    const prefix = formatted.substring(3, 5);

    if (['24', '25', '54', '55', '59'].includes(prefix)) {
      return 'MTN';
    } else if (['20', '50'].includes(prefix)) {
      return 'VODAFONE';
    } else if (['26', '27', '56', '57'].includes(prefix)) {
      return 'AIRTELTIGO';
    }

    return 'UNKNOWN';
  }

  /**
   * Get USSD shortcode
   * @returns {String} - USSD shortcode
   */
  getShortcode() {
    return this.shortcode;
  }

  /**
   * Generate USSD session ID
   * @returns {String} - Session ID
   */
  generateSessionId() {
    return `USSD_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }
}

module.exports = new ArkeselService();