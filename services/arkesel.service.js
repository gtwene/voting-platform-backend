const axios = require('axios');
const cache = require('memory-cache');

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
    this.paymentBaseUrl = 'https://payment.arkesel.com/api/v1';
  }

  /**
   * Process USSD request from Arkesel
   * This is the main handler for incoming USSD requests
   * @param {Object} requestData - Data from Arkesel USSD callback
   * @returns {Object} - USSD response
   */
  processUSSDRequest(requestData) {
    const {
      sessionID,
      userID,
      newSession,
      msisdn,
      userData,
      network,
    } = requestData;

    // Initialize new session
    if (newSession) {
      return this.handleNewSession(sessionID, msisdn, userID, network);
    }

    // Get existing session data
    const userResponseTracker = cache.get(sessionID);

    if (!userResponseTracker) {
      return {
        userID,
        sessionID,
        message: 'Session expired. Please dial the code again.',
        continueSession: false,
        msisdn
      };
    }

    const lastResponse = userResponseTracker[userResponseTracker.length - 1];

    // Route to appropriate handler based on current level
    switch (lastResponse.level) {
      case 1:
        return this.handleMainMenu(sessionID, userID, msisdn, userData, network, userResponseTracker);
      
      case 2:
        return this.handleContestSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
      
      case 3:
        return this.handleContestantSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
      
      case 4:
        return this.handleAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
      
      default:
        return {
          userID,
          sessionID,
          message: 'An error occurred. Please try again.',
          continueSession: false,
          msisdn
        };
    }
  }

  /**
   * Handle new USSD session
   */
  handleNewSession(sessionID, msisdn, userID, network) {
    const message = "Welcome to eBallot Voting System\n" +
      "1. Vote for Contest\n" +
      "2. Check Vote Status\n" +
      "3. Help";
    
    const continueSession = true;

    const currentState = {
      sessionID,
      msisdn,
      userID,
      network,
      message,
      level: 1,
      page: 1,
    };

    const userResponseTracker = [{ ...currentState }];
    cache.put(sessionID, userResponseTracker, 600000); // 10 minutes cache

    return {
      userID,
      sessionID,
      message,
      continueSession,
      msisdn
    };
  }

  /**
   * Handle main menu selection
   */
  handleMainMenu(sessionID, userID, msisdn, userData, network, userResponseTracker) {
    let message;
    let continueSession;
    let level;

    switch (userData) {
      case '1':
        // TODO: Fetch active contests from database
        message = "Select a contest to vote:\n" +
          "1. Best Artist 2025\n" +
          "2. Miss Ghana 2025\n" +
          "3. Best Chef Contest\n\n" +
          "0. Back";
        continueSession = true;
        level = 2;
        break;

      case '2':
        message = "Enter your vote reference number to check status:";
        continueSession = true;
        level = 5; // New level for status check
        break;

      case '3':
        message = "eBallot - Secure Mobile Voting\n" +
          "Vote for your favorite contestants via USSD.\n" +
          "Charges apply per vote.\n\n" +
          "0. Back to Menu";
        continueSession = true;
        level = 1;
        break;

      case '0':
        message = "Thank you for using eBallot!";
        continueSession = false;
        level = 0;
        break;

      default:
        message = "Invalid option. Please try again.\n\n" +
          "1. Vote for Contest\n" +
          "2. Check Vote Status\n" +
          "3. Help";
        continueSession = true;
        level = 1;
        break;
    }

    const currentState = {
      sessionID,
      userID,
      level,
      msisdn,
      message,
      userData,
      network,
      page: 1,
    };

    userResponseTracker.push({ ...currentState });
    cache.put(sessionID, userResponseTracker, 600000);

    return {
      userID,
      sessionID,
      message,
      continueSession,
      msisdn
    };
  }

  /**
   * Handle contest selection
   */
  handleContestSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
    let message;
    let continueSession;
    let level;
    let selectedContest;

    switch (userData) {
      case '1':
        selectedContest = 'Best Artist 2025';
        // TODO: Fetch contestants from database
        message = `${selectedContest} - Select contestant:\n` +
          "1. Sarkodie\n" +
          "2. Stonebwoy\n" +
          "3. Shatta Wale\n\n" +
          "#. Next Page\n" +
          "0. Back";
        continueSession = true;
        level = 3;
        break;

      case '2':
        selectedContest = 'Miss Ghana 2025';
        message = `${selectedContest} - Select contestant:\n` +
          "1. Contestant A\n" +
          "2. Contestant B\n" +
          "3. Contestant C\n\n" +
          "#. Next Page\n" +
          "0. Back";
        continueSession = true;
        level = 3;
        break;

      case '3':
        selectedContest = 'Best Chef Contest';
        message = `${selectedContest} - Select contestant:\n` +
          "1. Chef Nana\n" +
          "2. Chef Kofi\n" +
          "3. Chef Ama\n\n" +
          "0. Back";
        continueSession = true;
        level = 3;
        break;

      case '0':
        // Go back to main menu
        return this.handleNewSession(sessionID, msisdn, userID, network);

      default:
        message = "Invalid option. Please select a valid contest.\n\n" +
          "1. Best Artist 2025\n" +
          "2. Miss Ghana 2025\n" +
          "3. Best Chef Contest\n\n" +
          "0. Back";
        continueSession = true;
        level = 2;
        break;
    }

    const currentState = {
      sessionID,
      userID,
      level,
      msisdn,
      message,
      userData,
      network,
      page: 1,
      selectedContest,
    };

    userResponseTracker.push({ ...currentState });
    cache.put(sessionID, userResponseTracker, 600000);

    return {
      userID,
      sessionID,
      message,
      continueSession,
      msisdn
    };
  }

  /**
   * Handle contestant selection
   */
  handleContestantSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
    let message;
    let continueSession;
    let level;
    let selectedContestant;

    if (userData === '0') {
      // Go back to contest selection
      message = "Select a contest to vote:\n" +
        "1. Best Artist 2025\n" +
        "2. Miss Ghana 2025\n" +
        "3. Best Chef Contest\n\n" +
        "0. Back";
      level = 2;
      continueSession = true;
    } else if (userData === '#') {
      // Handle pagination if needed
      message = "Next page of contestants...\n" +
        "4. Contestant D\n" +
        "5. Contestant E\n\n" +
        "*. Previous Page\n" +
        "0. Back";
      level = 3;
      continueSession = true;
    } else if (['1', '2', '3', '4', '5'].includes(userData)) {
      // Valid contestant selection
      selectedContestant = userData;
      message = `Enter amount to vote (Min: GHS 1.00):\n\n` +
        "Vote costs apply.\n" +
        "0. Cancel";
      level = 4;
      continueSession = true;
    } else {
      message = "Invalid selection. Please try again.\n\n" +
        "1. Contestant A\n" +
        "2. Contestant B\n" +
        "3. Contestant C\n\n" +
        "0. Back";
      level = 3;
      continueSession = true;
    }

    const currentState = {
      sessionID,
      userID,
      level,
      msisdn,
      message,
      userData,
      network,
      page: lastResponse.page || 1,
      selectedContest: lastResponse.selectedContest,
      selectedContestant,
    };

    userResponseTracker.push({ ...currentState });
    cache.put(sessionID, userResponseTracker, 600000);

    return {
      userID,
      sessionID,
      message,
      continueSession,
      msisdn
    };
  }

  /**
   * Handle amount entry and initiate payment
   */
  handleAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
    if (userData === '0') {
      // Cancel and go back
      return this.handleContestSelection(sessionID, userID, msisdn, lastResponse.selectedContest, network, userResponseTracker, lastResponse);
    }

    const amount = parseFloat(userData);

    if (isNaN(amount) || amount < 1) {
      const message = "Invalid amount. Please enter a valid amount (Min: GHS 1.00):\n\n0. Cancel";
      
      const currentState = {
        sessionID,
        userID,
        level: 4,
        msisdn,
        message,
        userData,
        network,
        page: lastResponse.page || 1,
        selectedContest: lastResponse.selectedContest,
        selectedContestant: lastResponse.selectedContestant,
      };

      userResponseTracker.push({ ...currentState });
      cache.put(sessionID, userResponseTracker, 600000);

      return {
        userID,
        sessionID,
        message,
        continueSession: true,
        msisdn
      };
    }

    // Initiate mobile money payment
    const uniqueRef = `VOTE_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    // Store payment reference in cache
    cache.put(uniqueRef, {
      msisdn,
      amount,
      network,
      selectedContest: lastResponse.selectedContest,
      selectedContestant: lastResponse.selectedContestant,
      sessionID,
    }, 600000);

    // Initiate payment (fire and forget - handle response in webhook)
    this.initiatePayment(msisdn, amount, network, uniqueRef).catch(err => {
      console.error('Payment initiation error:', err);
    });

    const message = `Please approve GHS ${amount.toFixed(2)} payment on your phone.\n\n` +
      `Voting for: ${lastResponse.selectedContest}\n` +
      `Contestant: ${lastResponse.selectedContestant}\n\n` +
      `Dial *170# if prompt doesn't appear.\n` +
      `Ref: ${uniqueRef.substring(0, 12)}...`;

    return {
      userID,
      sessionID,
      message,
      continueSession: false,
      msisdn
    };
  }

  /**
   * Initiate Arkesel payment
   */
  async initiatePayment(accountNumber, amount, network, merchantReference) {
    try {
      const paymentRequest = {
        account_number: this.formatPhoneNumber(accountNumber),
        merchant_reference: merchantReference,
        channel: "mobile-money",
        provider: network.toLowerCase(),
        transaction_type: "debit",
        amount: amount,
        purpose: "voting payment",
        service_name: "eBallot Voting",
        currency: "GHS",
      };

      const response = await axios({
        method: 'post',
        url: `${this.paymentBaseUrl}/payment/charge/initiate`,
        data: paymentRequest,
        headers: {
          'api-key': this.apiKey,
          'Content-Type': 'application/json',
        }
      });

      console.log('Payment initiated:', response.data);
      return response.data;
    } catch (error) {
      console.error('Payment initiation error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Verify Arkesel payment
   */
  async verifyPayment(transactionRef) {
    try {
      const response = await axios({
        method: 'get',
        url: `${this.paymentBaseUrl}/verify/transaction/${transactionRef}`,
        headers: {
          'api-key': this.apiKey,
        }
      });

      return response.data;
    } catch (error) {
      console.error('Payment verification error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send SMS notification via Arkesel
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
      console.error('SMS send error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Format phone number for Arkesel (international format)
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
      return 'mtn';
    } else if (['20', '50'].includes(prefix)) {
      return 'vodafone';
    } else if (['26', '27', '56', '57'].includes(prefix)) {
      return 'airteltigo';
    }

    return 'mtn'; // Default
  }

  /**
   * Get USSD shortcode
   */
  getShortcode() {
    return this.shortcode;
  }

  /**
   * Clear session cache
   */
  clearSession(sessionID) {
    cache.del(sessionID);
  }
}

module.exports = new ArkeselService();