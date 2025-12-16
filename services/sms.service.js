// ============================================
// SMS SERVICE FOR VOTING PLATFORM
// services/sms.service.js
// ============================================

const axios = require('axios');
const config = require('../config/env');

class SMSService {
  constructor() {
    this.endPoint = 'https://api.mnotify.com/api/sms/quick';
    this.apiKey = process.env.MNOTIFY_API_KEY || '';
    this.sender = 'eBallotBox';
  }

  /**
   * Main method to send SMS via mnotify API
   * @param {String|Array} recipients - Phone number(s) to send to
   * @param {String} message - SMS message content
   * @returns {Object} - API response
   */
  async sendSMS(recipients, message) {
    try {
      // Ensure recipients is an array
      const recipientArray = Array.isArray(recipients) ? recipients : [recipients];
      
      // Validate API key
      if (!this.apiKey) {
        console.error('MNOTIFY_API_KEY is not set in environment variables');
        throw new Error('SMS service not configured - API key missing');
      }

      const data = {
        'recipient': recipientArray,
        'sender': this.sender,
        'message': message,
        'is_schedule': 'false',
        'schedule_date': ''
      };

      const url = this.endPoint + '?key=' + this.apiKey;
      
      const axiosConfig = {
        method: 'post',
        url: url,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        data: data
      };

      console.log(`Sending SMS to ${recipientArray.join(', ')}...`);
      const response = await axios(axiosConfig);
      console.log('SMS sent successfully:', JSON.stringify(response.data));
      return response.data;
    } catch (error) {
      console.error('SMS sending failed:', error.response?.data || error.message);
      throw new Error('Failed to send SMS notification');
    }
  }

  /**
   * Format phone number to Ghana format (233XXXXXXXXX)
   * @param {String} phoneNumber - Raw phone number
   * @returns {String|null} - Formatted phone number or null
   */
  formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return null;
    
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/[^\d]/g, '');
    
    // Handle Ghana phone numbers
    if (cleaned.startsWith('0')) {
      cleaned = '233' + cleaned.substring(1);
    }
    
    if (!cleaned.startsWith('233')) {
      cleaned = '233' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Send SMS when user registers (pending approval)
   * @param {String} phone - Phone number
   * @param {String} userName - User's full name
   * @param {String} companyName - Company/Organization name
   */
  async sendPendingRegistrationSMS(phone, userName, companyName) {
    const message = `Hello ${userName},\n\nYour registration for ${companyName} on eBallot Box has been received and is pending approval.\n\nYou will receive a notification once your account is approved.\n\nThank you!`;
    
    return this.sendSMS(phone, message);
  }

  /**
   * Send SMS to company contact when registered
   * @param {String} phone - Company phone number
   * @param {String} companyName - Company name
   * @param {String} adminName - Admin who registered
   */
  async sendCompanyRegistrationSMS(phone, companyName, adminName) {
    const message = `${companyName} has been registered on eBallot Box by ${adminName}.\n\nYour account is pending approval. You will be notified once approved.\n\neBallotBox Team`;
    
    return this.sendSMS(phone, message);
  }

  /**
   * Notify super admin(s) about new registration
   * @param {Array} phones - Array of admin phone numbers
   * @param {String} companyName - Company name
   * @param {String} userName - User name
   * @param {String} email - User email
   * @param {String} role - User role
   */
  async sendAdminNewRegistrationNotification(phones, companyName, userName, email, role) {
    const message = `🔔 NEW REGISTRATION\n\nCompany: ${companyName}\nAdmin: ${userName}\nEmail: ${email}\nRole: ${role}\n\nPlease review and approve in the admin panel.`;
    
    const promises = phones.map(phone => this.sendSMS(phone, message));
    return Promise.allSettled(promises);
  }

  /**
   * Send approval SMS to user
   * @param {String} phone - User phone number
   * @param {String} userName - User's full name
   * @param {String} companyName - Company name
   */
  async sendApprovalSMS(phone, userName, companyName) {
    const message = `🎉 Congratulations ${userName}!\n\nYour ${companyName} account on eBallot Box has been approved.\n\nYou can now login and start creating contests.\n\neBallotBox Team`;
    
    return this.sendSMS(phone, message);
  }

  /**
   * Send rejection SMS to user
   * @param {String} phone - User phone number
   * @param {String} userName - User's full name
   * @param {String} companyName - Company name
   * @param {String} reason - Rejection reason
   */
  async sendRejectionSMS(phone, userName, companyName, reason) {
    const message = `Hello ${userName},\n\nYour registration for ${companyName} on eBallot Box has been rejected.\n\nReason: ${reason}\n\nPlease contact support for more information.\n\neBallotBox Team`;
    
    return this.sendSMS(phone, message);
  }

  /**
   * Notify super admin(s) about user login
   * @param {Array} phones - Array of admin phone numbers
   * @param {String} userName - User name
   * @param {String} email - User email
   * @param {String} role - User role
   * @param {String} companyName - Company name (if available)
   * @param {String} loginTime - Login timestamp
   */
  async sendAdminLoginNotification(phones, userName, email, role, companyName, loginTime) {
    const companyInfo = companyName ? `\nCompany: ${companyName}` : '';
    const message = `🔔 USER LOGIN ALERT\n\nUser: ${userName}\nEmail: ${email}\nRole: ${role}${companyInfo}\nTime: ${loginTime}\n\neBallotBox Team`;
    
    const promises = phones.map(phone => this.sendSMS(phone, message));
    return Promise.allSettled(promises);
  }
}

module.exports = new SMSService();