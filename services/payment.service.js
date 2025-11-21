const prisma = require('../config/database');
const axios = require('axios');
const config = require('../config/env');
const { PAYMENT_STATUS, PAYMENT_METHODS, USER_ROLES } = require('../config/constants');
const smsService = require('./sms.service');
const ArkeselService = require('./arkesel.service');
const AppsNmobileService = require('./appsnmobile.service');

/**
 * Payment Service
 */
class PaymentService {
  /**
   * Initialize payment with Paystack
   * ✅ UPDATED: Now supports both WEB and USSD payments
   */
  static async initializePaystackPayment(voteId, phoneNumber = null) {
    const vote = await prisma.vote.findUnique({
      where: { id: voteId },
      include: {
        contest: true,
        contestant: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!vote) {
      throw new Error('Vote not found');
    }

    if (vote.status === 'COMPLETED') {
      throw new Error('Vote already paid');
    }

    const email = phoneNumber 
      ? `${phoneNumber.replace(/[^0-9]/g, '')}@eballotbox.voting` 
      : 'noreply@eballotbox.voting';

    const amount = vote.contest.votePrice * vote.voteCount * 100;
    const reference = `NFA-${Date.now()}-${voteId.substring(0, 8)}`;

    const payment = await prisma.payment.create({
      data: {
        voteId,
        contestId: vote.contestId,
        userId: vote.userId,
        amount: vote.contest.votePrice * vote.voteCount,
        method: PAYMENT_METHODS.PAYSTACK,
        status: PAYMENT_STATUS.PENDING,
        reference,
        phoneNumber,
        metadata: {
          contestantName: vote.contestant.name,
          voteCount: vote.voteCount,
          initiatedVia: phoneNumber ? 'USSD' : 'WEB',
        },
      },
    });

    try {
      const response = await axios.post(
        'https://api.paystack.co/transaction/initialize',
        {
          email,
          amount,
          reference,
          channels: ['mobile_money', 'card'],
          callback_url: config.paystack.callbackUrl,
          metadata: {
            voteId,
            paymentId: payment.id,
            contestId: vote.contestId,
            contestantName: vote.contestant.name,
            phoneNumber: phoneNumber,
            initiatedVia: phoneNumber ? 'USSD' : 'WEB',
          },
        },
        {
          headers: {
            Authorization: `Bearer ${config.paystack.secretKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      try {
        if (phoneNumber) {
          const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
          if (formattedPhone) {
            const message = `Payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${payment.amount}\nReference: ${reference}\n\nComplete payment to confirm your votes.\n\neBallot Box`;
            await smsService.sendSMS(formattedPhone, message);
            console.log(`Payment initiation SMS sent to ${formattedPhone}`);
          }
        }
      } catch (smsError) {
        console.error('Failed to send payment initiation SMS:', smsError.message);
      }

      return {
        paymentId: payment.id,
        reference,
        authorizationUrl: response.data.data.authorization_url,
        accessCode: response.data.data.access_code,
      };
    } catch (error) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PAYMENT_STATUS.FAILED },
      });

      throw new Error(
        error.response?.data?.message || 'Failed to initialize payment'
      );
    }
  }


  /**
   *  MTN FIX: Longer delay strategy to ensure USSD session fully closes
   * MTN requires the session to be completely terminated before sending prompt
   * 
   * @param {String} voteId - Vote ID
   * @param {String} phoneNumber - Customer phone
   * @returns {Object} - USSD payment initialization data
   */
  // static async initializeUSSDPayment(voteId, phoneNumber) {
  //   console.log('🆕 Initializing USSD payment with AppsNmobile...');
    
    
  //   const vote = await prisma.vote.findUnique({
  //     where: { id: voteId },
  //     include: {
  //       contest: true,
  //       contestant: { select: { name: true } },
  //     },
  //   });

  //   if (!vote) throw new Error('Vote not found');
  //   if (vote.status === 'COMPLETED') throw new Error('Vote already paid');

  //   const amount = vote.contest.votePrice * vote.voteCount;
  //   const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;
  //   const network = AppsNmobileService.detectNetwork(phoneNumber);

  
  //   const payment = await prisma.payment.create({
  //     data: {
  //       voteId,
  //       contestId: vote.contestId,
  //       userId: vote.userId,
  //       amount: amount,
  //       method: PAYMENT_METHODS.USSD,
  //       status: PAYMENT_STATUS.PENDING,
  //       reference,
  //       phoneNumber,
  //       metadata: {
  //         contestantName: vote.contestant.name,
  //         voteCount: vote.voteCount,
  //         network: network,
  //         initiatedVia: 'USSD',
  //         paymentGateway: 'AppsNmobile',
  //       },
  //     },
  //   });


  //   setImmediate(async () => {
  //     try {
  //       //console.log('🔄 Background thread started for payment:', reference);
        
      
  //       // if (network === 'MTN') {
  //       //  const delay = 3500;
  //       //   console.log(`⏳ MTN detected - waiting ${delay}ms to ensure USSD session closes...`);
  //       //   console.log('💡 This delay allows MTN to send prompt directly to user screen instead of approvals menu');
  //       //   await new Promise(resolve => setTimeout(resolve, delay));
  //       // } else {
  //       //   // other networks
  //       //   const delay = 2000; 
  //       //   console.log(`⏳ ${network} detected - waiting ${delay}ms...`);
  //       //   await new Promise(resolve => setTimeout(resolve, delay));
  //       // }

  //       // AppsNmobile
  //       //console.log('📤 Sending payment request to AppsNmobile...');
  //       const paymentResult = await AppsNmobileService.initiatePayment({
  //         phoneNumber: phoneNumber,
  //         amount: amount,
  //         reference: reference,
  //         description: `Vote ${vote.contestant.name}`,
  //       });

  //       // Update payment with API response -- Godfrey
  //       await prisma.payment.update({
  //         where: { id: payment.id },
  //         data: {
  //           metadata: {
  //             ...payment.metadata,
  //             appsNmobileResponse: paymentResult,
  //             backgroundThreadCompleted: true,
  //             completedAt: new Date().toISOString(),
  //           },
  //         },
  //       });

  //       console.log('✅ Background payment request completed:', paymentResult.success);

        
  //       try {
  //         const formattedPhone = AppsNmobileService.formatPhoneNumber(phoneNumber);
          
  //         let smsMessage;
          
  //         if (network === 'MTN') {
  //           smsMessage = `Vote Payment Initiated!\n\n` +
  //             `Contestant: ${vote.contestant.name}\n` +
  //             `Votes: ${vote.voteCount}\n` +
  //             `Amount: GHS ${amount}\n\n` +
  //             `✅ A payment prompt will appear on your screen shortly.\n` +
  //             `Enter your MoMo PIN to approve.\n\n` +
  //             `If prompt doesn't appear, dial *170# > Approvals\n\n` +
  //             `Ref: ${reference.substring(0, 20)}\n\n` +
  //             `eBallot Box`;
  //         } else if (network === 'VOD') {
  //           smsMessage = `Vote Payment Initiated!\n\n` +
  //             `Contestant: ${vote.contestant.name}\n` +
  //             `Votes: ${vote.voteCount}\n` +
  //             `Amount: GHS ${amount}\n\n` +
  //             `A payment prompt has been sent to your Vodafone Cash.\n` +
  //             `Please enter your PIN to approve.\n\n` +
  //             `Ref: ${reference.substring(0, 20)}\n\n` +
  //             `eBallot Box`;
  //         } else {
  //           smsMessage = `Vote Payment Initiated!\n\n` +
  //             `Contestant: ${vote.contestant.name}\n` +
  //             `Votes: ${vote.voteCount}\n` +
  //             `Amount: GHS ${amount}\n\n` +
  //             `Please approve the payment prompt on your ${network} phone.\n\n` +
  //             `Ref: ${reference.substring(0, 20)}\n\n` +
  //             `eBallot Box`;
  //         }
          
  //         await smsService.sendSMS(formattedPhone, smsMessage);
  //         console.log(`✅ USSD payment SMS sent to ${formattedPhone} (${network})`);
  //       } catch (smsError) {
  //         console.error('❌ Failed to send USSD SMS:', smsError.message);
  //       }

  //     } catch (error) {
  //       console.error('❌ Background thread error:', error.message);
        
  //       await prisma.payment.update({
  //         where: { id: payment.id },
  //         data: { 
  //           status: PAYMENT_STATUS.FAILED,
  //           metadata: { 
  //             ...payment.metadata, 
  //             backgroundError: error.message,
  //             backgroundThreadCompleted: false,
  //           },
  //         },
  //       });
  //     }
  //   });

    
  //   //console.log('✅ Returning immediate response - USSD session will end');
    
  //   return {
  //     paymentId: payment.id,
  //     reference,
  //     network: network,
  //     amount: amount,
  //     message: network === 'MTN' 
  //       ? 'Payment initiated. A prompt will appear on your screen shortly. Enter your PIN to approve.'
  //       : 'Payment initiated. Check your phone for the payment prompt.',
  //     userInstruction: network === 'MTN' 
  //       ? 'A payment prompt will appear on your screen. Enter your MoMo PIN to approve.'
  //       : 'Check your phone and enter your MoMo PIN to approve payment',
  //     success: true,
  //   };
  // }

//   static async initializeUSSDPayment(voteId, phoneNumber) {
//   console.log('🆕 Initializing USSD payment with AppsNmobile...');
  
//   const vote = await prisma.vote.findUnique({
//     where: { id: voteId },
//     include: {
//       contest: true,
//       contestant: { select: { name: true } },
//     },
//   });

//   if (!vote) throw new Error('Vote not found');
//   if (vote.status === 'COMPLETED') throw new Error('Vote already paid');

//   const amount = vote.contest.votePrice * vote.voteCount;
//   const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;
//   const network = AppsNmobileService.detectNetwork(phoneNumber);

//   const payment = await prisma.payment.create({
//     data: {
//       voteId,
//       contestId: vote.contestId,
//       userId: vote.userId,
//       amount: amount,
//       method: PAYMENT_METHODS.USSD,
//       status: PAYMENT_STATUS.PENDING,
//       reference,
//       phoneNumber,
//       metadata: {
//         contestantName: vote.contestant.name,
//         voteCount: vote.voteCount,
//         network: network,
//         initiatedVia: 'USSD',
//         paymentGateway: 'AppsNmobile',
//       },
//     },
//   });

//   // ========== ASYNC: Start Background Thread ==========
//   setImmediate(async () => {
//     try {
//       console.log('🔄 Background thread started for payment:', reference);
      
//       // 🔥 NEW: Call API immediately (no delay before)
//       console.log('📤 Sending payment request to AppsNmobile...');
//       const paymentResult = await AppsNmobileService.initiatePayment({
//         phoneNumber: phoneNumber,
//         amount: amount,
//         reference: reference,
//         description: `Vote ${vote.contestant.name}`,
//       });

//       // 🔥 CRITICAL: Delay AFTER API call for MTN
//       // This matches AppsNmobile's working code implementation
//       if (network === 'MTN') {
//         const delay = 2500; // 2.5 seconds (from their code)
//         console.log(`⏳ MTN detected - adding ${delay}ms delay AFTER API call...`);
//         console.log('📡 Allowing MTN network to process payment request');
//         await new Promise(resolve => setTimeout(resolve, delay));
//       }

//       // Update payment with API response
//       await prisma.payment.update({
//         where: { id: payment.id },
//         data: {
//           metadata: {
//             ...payment.metadata,
//             appsNmobileResponse: paymentResult,
//             backgroundThreadCompleted: true,
//             completedAt: new Date().toISOString(),
//           },
//         },
//       });

//       console.log('✅ Background payment request completed:', paymentResult.success);

//       // Send SMS
//       try {
//         const formattedPhone = AppsNmobileService.formatPhoneNumber(phoneNumber);
        
//         let smsMessage;
        
//         if (network === 'MTN') {
//           smsMessage = `Vote Payment Initiated!\n\n` +
//             `Contestant: ${vote.contestant.name}\n` +
//             `Votes: ${vote.voteCount}\n` +
//             `Amount: GHS ${amount}\n\n` +
//             `✅ A payment prompt should appear on your screen.\n` +
//             `Enter your MoMo PIN to approve.\n\n` +
//             `If prompt doesn't appear, dial *170# > Approvals\n\n` +
//             `Ref: ${reference.substring(0, 20)}\n\n` +
//             `eBallot Box`;
//         } else if (network === 'VOD') {
//           smsMessage = `Vote Payment Initiated!\n\n` +
//             `Contestant: ${vote.contestant.name}\n` +
//             `Votes: ${vote.voteCount}\n` +
//             `Amount: GHS ${amount}\n\n` +
//             `A payment prompt has been sent to your Vodafone Cash.\n` +
//             `Please enter your PIN to approve.\n\n` +
//             `Ref: ${reference.substring(0, 20)}\n\n` +
//             `eBallot Box`;
//         } else {
//           smsMessage = `Vote Payment Initiated!\n\n` +
//             `Contestant: ${vote.contestant.name}\n` +
//             `Votes: ${vote.voteCount}\n` +
//             `Amount: GHS ${amount}\n\n` +
//             `Please approve the payment prompt on your ${network} phone.\n\n` +
//             `Ref: ${reference.substring(0, 20)}\n\n` +
//             `eBallot Box`;
//         }
        
//         await smsService.sendSMS(formattedPhone, smsMessage);
//         console.log(`✅ USSD payment SMS sent to ${formattedPhone} (${network})`);
//       } catch (smsError) {
//         console.error('❌ Failed to send USSD SMS:', smsError.message);
//       }

//     } catch (error) {
//       console.error('❌ Background thread error:', error.message);
      
//       await prisma.payment.update({
//         where: { id: payment.id },
//         data: { 
//           status: PAYMENT_STATUS.FAILED,
//           metadata: { 
//             ...payment.metadata, 
//             backgroundError: error.message,
//             backgroundThreadCompleted: false,
//           },
//         },
//       });
//     }
//   });

//   // ========== SYNC: Return Immediate Response ==========
//   console.log('✅ Returning immediate response - USSD session will end');
  
//   return {
//     paymentId: payment.id,
//     reference,
//     network: network,
//     amount: amount,
//     message: network === 'MTN' 
//       ? 'Payment initiated. A prompt will appear on your screen shortly.'
//       : 'Payment initiated. Check your phone for the payment prompt.',
//     userInstruction: network === 'MTN' 
//       ? 'Payment prompt will appear on screen. Enter your MoMo PIN.'
//       : 'Check your phone and enter your MoMo PIN to approve payment',
//     success: true,
//   };
// }


/**
 * Initialize USSD payment - creates vote and payment records, then calls AppsNmobile
 * Works exactly like initializePaystackPayment but for USSD
 */
static async initializeUSSDPayment(voteData) {
  const {
    contestantId,
    contestId,
    categoryId,
    voteCount,
    phoneNumber,
  } = voteData;

  console.log('🆕 Initializing USSD payment with vote creation...');

  try {
    // Step 1: Create vote record (just like Paystack does)
    const vote = await prisma.vote.create({
      data: {
        contestantId,
        contestId,
        categoryId,
        voteCount,
        voterPhone: phoneNumber,
        status: 'PENDING',
        voterName: `USSD-${phoneNumber.slice(-4)}`,
      },
      include: {
        contest: true,
        contestant: { select: { name: true } },
      },
    });

    console.log('✅ Vote created:', vote.id);

    // Step 2: Calculate amount
    const amount = vote.contest.votePrice * vote.voteCount;
    const reference = `USSD-${Date.now()}-${vote.id.substring(0, 8)}`;
    const network = AppsNmobileService.detectNetwork(phoneNumber);

    // Step 3: Create payment record (just like Paystack does)
    const payment = await prisma.payment.create({
      data: {
        voteId: vote.id,
        contestId: vote.contestId,
        userId: vote.userId,
        amount: amount,
        method: PAYMENT_METHODS.USSD,
        status: PAYMENT_STATUS.PENDING,
        reference,
        phoneNumber,
        metadata: {
          contestantName: vote.contestant.name,
          voteCount: vote.voteCount,
          network: network,
          initiatedVia: 'USSD',
          paymentGateway: 'AppsNmobile',
        },
      },
    });

    console.log('✅ Payment record created:', payment.id);

    // Step 4: Start background thread to call AppsNmobile API
    setImmediate(async () => {
      try {
        // Minimal delay to let USSD message display
        // const delay = 1000; // 1 second
        // console.log(`⏳ Waiting ${delay}ms before calling AppsNmobile API...`);
        // await new Promise(resolve => setTimeout(resolve, delay));
       // Network-specific delays (restore original working values)
if (network === 'MTN') {
  const delay = 1000; // 1 second for MTN (works now)
  console.log(`⏳ MTN detected - waiting ${delay}ms before calling AppsNmobile API...`);
  await new Promise(resolve => setTimeout(resolve, delay));
} else {
  const delay = 2000; // 2 seconds for Vodafone/AirtelTigo (original working value)
  console.log(`⏳ ${network} detected - waiting ${delay}ms before calling AppsNmobile API...`);
  await new Promise(resolve => setTimeout(resolve, delay));
}

        console.log('📤 Calling AppsNmobile API...');
        const paymentResult = await AppsNmobileService.initiatePayment({
          phoneNumber: phoneNumber,
          amount: amount,
          reference: reference,
          description: `Vote ${vote.contestant.name}`,
        });

        // Update payment with API response
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            metadata: {
              ...payment.metadata,
              appsNmobileResponse: paymentResult,
              apiCallCompleted: true,
              apiCalledAt: new Date().toISOString(),
            },
          },
        });

        console.log('✅ AppsNmobile API call completed:', paymentResult.success);

        // Send SMS notification
        try {
          const formattedPhone = AppsNmobileService.formatPhoneNumber(phoneNumber);
          
          let smsMessage;
          if (network === 'MTN') {
            smsMessage = `Vote Payment Initiated!\n\n` +
              `Contestant: ${vote.contestant.name}\n` +
              `Votes: ${vote.voteCount}\n` +
              `Amount: GHS ${amount}\n\n` +
              `✅ A payment prompt should appear on your screen.\n` +
              `Enter your MoMo PIN to approve.\n\n` +
              `If prompt doesn't appear, dial *170# > Approvals\n\n` +
              `Ref: ${reference.substring(0, 20)}\n\n` +
              `eBallot Box`;
          } else if (network === 'VOD') {
            smsMessage = `Vote Payment Initiated!\n\n` +
              `Contestant: ${vote.contestant.name}\n` +
              `Votes: ${vote.voteCount}\n` +
              `Amount: GHS ${amount}\n\n` +
              `A payment prompt has been sent to your Vodafone Cash.\n` +
              `Please enter your PIN to approve.\n\n` +
              `Ref: ${reference.substring(0, 20)}\n\n` +
              `eBallot Box`;
          } else {
            smsMessage = `Vote Payment Initiated!\n\n` +
              `Contestant: ${vote.contestant.name}\n` +
              `Votes: ${vote.voteCount}\n` +
              `Amount: GHS ${amount}\n\n` +
              `Please approve the payment prompt on your ${network} phone.\n\n` +
              `Ref: ${reference.substring(0, 20)}\n\n` +
              `eBallot Box`;
          }
          
          await smsService.sendSMS(formattedPhone, smsMessage);
          console.log(`✅ USSD payment SMS sent to ${formattedPhone} (${network})`);
        } catch (smsError) {
          console.error('❌ Failed to send USSD SMS:', smsError.message);
        }

      } catch (error) {
        console.error('❌ Background thread error:', error.message);
        
        // Mark payment as failed
        await prisma.payment.update({
          where: { id: payment.id },
          data: { 
            status: PAYMENT_STATUS.FAILED,
            metadata: { 
              ...payment.metadata, 
              backgroundError: error.message,
              apiCallCompleted: false,
            },
          },
        });
      }
    });

    // Step 5: Return immediately (just like Paystack does)
    console.log('✅ Returning immediate response - background thread will handle API call');
    
    return {
      paymentId: payment.id,
      voteId: vote.id,
      reference,
      network: network,
      amount: amount,
      message: network === 'MTN' 
        ? 'Payment initiated. Prompt will appear on your screen shortly.'
        : 'Payment initiated. Check your phone for the payment prompt.',
      success: true,
    };

  } catch (error) {
    console.error('❌ USSD payment initialization error:', error);
    throw error;
  }
}



  /**
   * Complete USSD payment
   */
  static async completeUSSDPayment(reference, callbackData = {}) {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: { vote: { include: { contestant: true, contest: true } } },
    });

    if (!payment) throw new Error('Payment not found');
    if (payment.status === 'COMPLETED') {
      return { success: true, message: 'Payment already completed', payment };
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          metadata: {
            ...payment.metadata,
            appsNmobileCallback: callbackData,
            completedAt: new Date().toISOString(),
          },
        },
      });

      const updatedVote = await tx.vote.update({
        where: { id: payment.voteId },
        data: { status: 'COMPLETED' },
      });

      const updatedContestant = await tx.contestant.update({
        where: { id: payment.vote.contestantId },
        data: { voteCount: { increment: payment.vote.voteCount } },
      });

      return { payment: updatedPayment, vote: updatedVote, contestant: updatedContestant };
    });

    // Send success SMS
    try {
      const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
      if (phoneNumber) {
        const message = `Payment Successful!\n\n` +
          `Your ${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} have been recorded.\n\n` +
          `Amount: GHS ${payment.amount}\n` +
          `Reference: ${reference}\n\n` +
          `Thank you for voting!\n\neBallot Box`;
        
        await smsService.sendSMS(phoneNumber, message);
      }
    } catch (smsError) {
      console.error('Failed to send USSD payment success SMS:', smsError.message);
    }

    return { success: true, message: 'Payment completed successfully', payment: result.payment, vote: result.vote };
  }

  /**
   * Handle AppsNmobile callback
   */
  static async handleAppsNmobileCallback(callbackData) {
    const processedCallback = AppsNmobileService.processCallback(callbackData);
    const { success, transactionRef, status, description } = processedCallback;

    if (success) {
      return await this.completeUSSDPayment(transactionRef, callbackData);
    } else {
      const payment = await prisma.payment.findUnique({ where: { reference: transactionRef } });
      if (payment) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PAYMENT_STATUS.FAILED,
            metadata: {
              ...payment.metadata,
              failureReason: description,
              failureStatus: status,
              appsNmobileCallback: callbackData,
            },
          },
        });
      }
      return { success: false, message: description || 'Payment failed', status: status };
    }
  }

  /**
   * Verify USSD payment
   */
  static async verifyUSSDPayment(reference) {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: { vote: { include: { contestant: true, contest: true } } },
    });

    if (!payment) throw new Error('Payment not found');
    if (payment.status === 'COMPLETED') {
      return { success: true, message: 'Payment already verified', payment };
    }

    const statusResult = await AppsNmobileService.checkTransactionStatus(reference);
    const isSuccess = statusResult.status?.startsWith('000');

    if (isSuccess) {
      return await this.completeUSSDPayment(reference, statusResult.data);
    } else {
      return { success: false, message: 'Payment is pending or failed', status: statusResult.status, payment };
    }
  }

  /**
   * Verify Paystack payment
   */
  static async verifyPaystackPayment(reference) {
    try {
      console.log('=== PAYMENT VERIFICATION START ===');
      console.log('Reference received:', reference);

      if (!reference || typeof reference !== 'string') {
        console.error('Invalid reference format');
        throw new Error('Invalid reference format');
      }

      console.log('Looking up payment in database...');
      const payment = await prisma.payment.findUnique({
        where: { reference },
        include: {
          vote: { 
            include: { 
              contestant: true, 
              contest: true 
            } 
          },
        },
      });

      if (!payment) {
        console.error('Payment not found for reference:', reference);
        throw new Error(`Payment not found for reference: ${reference}`);
      }

      console.log('Payment found:', {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        voteId: payment.voteId,
      });

      if (payment.status === 'COMPLETED') {
        console.log('Payment already verified (idempotent)');
        return {
          success: true,
          message: 'Payment already verified',
          payment: {
            id: payment.id,
            reference: payment.reference,
            status: payment.status,
            amount: payment.amount,
          },
        };
      }

      console.log('Calling Paystack API...');
      if (!config.paystack.secretKey) {
        throw new Error('PAYSTACK_SECRET_KEY not configured in environment');
      }

      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${config.paystack.secretKey}`,
          },
        }
      );

      console.log('Paystack response received');
      const data = response.data?.data;

      if (!data) {
        console.error('Invalid Paystack response structure');
        throw new Error('Invalid Paystack response');
      }

      const { status, amount: amountMinor } = data;

      if (status !== 'success') {
        console.error('Paystack payment status is not success:', status);
        throw new Error(`Payment status is ${status}, expected success`);
      }

      const expectedMinor = Math.round((payment.amount || 0) * 100);
      if (Number(amountMinor) !== expectedMinor) {
        console.error('Amount mismatch!');
        throw new Error(
          `Amount mismatch: expected ${expectedMinor}, got ${amountMinor}`
        );
      }

      if (!payment.vote) {
        console.error('Vote not found for payment');
        throw new Error('Associated vote not found');
      }

      console.log('Starting transaction to update records...');
      const result = await prisma.$transaction(async (tx) => {
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'COMPLETED',
            metadata: {
              ...payment.metadata,
              paystackResponse: data,
            },
          },
        });

        const updatedVote = await tx.vote.update({
          where: { id: payment.voteId },
          data: { status: 'COMPLETED' },
        });

        const updatedContestant = await tx.contestant.update({
          where: { id: payment.vote.contestantId },
          data: {
            voteCount: {
              increment: payment.vote.voteCount,
            },
          },
        });

        return {
          payment: updatedPayment,
          vote: updatedVote,
          contestant: updatedContestant,
        };
      });

      console.log('=== PAYMENT VERIFICATION SUCCESS ===');

      try {
        const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
        if (phoneNumber) {
          const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
          if (formattedPhone) {
            const voterName = payment.vote.voterName || 'Valued Voter';
            const message = `🎉 Payment Successful!\n\nThank you ${voterName}! Your payment of GHS ${payment.amount} has been confirmed.\n\n${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} in ${payment.vote.contest.title} have been recorded.\n\nReference: ${reference}\n\neBallot Box`;
            await smsService.sendSMS(formattedPhone, message);
            console.log(`Payment success SMS sent to ${formattedPhone}`);
          }
        }
      } catch (smsError) {
        console.error('Failed to send payment success SMS:', smsError.message);
      }

      return {
        success: true,
        message: 'Payment verified successfully',
        payment: {
          id: result.payment.id,
          reference: result.payment.reference,
          status: result.payment.status,
          amount: result.payment.amount,
        },
        vote: {
          id: result.vote.id,
          status: result.vote.status,
          voteCount: result.vote.voteCount,
        },
      };
    } catch (error) {
      console.error('=== PAYMENT VERIFICATION ERROR ===');
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);

      if (error.response) {
        console.error('Paystack API error:', {
          status: error.response.status,
          data: error.response.data,
        });
      }

      throw error;
    }
  }

  static async getPaymentById(id) {
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        vote: {
          include: {
            contestant: {
              select: {
                id: true,
                name: true,
                contestantCode: true,
              },
            },
            contest: {
              select: {
                id: true,
                title: true,
                votePrice: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    return payment;
  }

  static async getContestPayments(contestId, userId, userRole, filters = {}) {
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          userId,
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    const { status, method, page = 1, pageSize = 20 } = filters;
    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = {
      contestId,
      ...(status && { status }),
      ...(method && { method }),
    };

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          vote: {
            include: {
              contestant: {
                select: {
                  name: true,
                  contestantCode: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.payment.count({ where }),
    ]);

    return {
      payments,
      pagination: {
        page: parseInt(page),
        pageSize: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  static async getPaymentStats(contestId, userId, userRole) {
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: {
          id: contestId,
          userId,
        },
      });

      if (!contest) {
        throw new Error('Contest not found or you do not have access');
      }
    }

    const stats = await prisma.payment.aggregate({
      where: {
        contestId,
        status: PAYMENT_STATUS.COMPLETED,
      },
      _sum: { amount: true },
      _count: true,
    });

    const paymentsByMethod = await prisma.payment.groupBy({
      by: ['method'],
      where: {
        contestId,
        status: PAYMENT_STATUS.COMPLETED,
      },
      _sum: { amount: true },
      _count: true,
    });

    return {
      totalRevenue: stats._sum.amount || 0,
      totalPayments: stats._count,
      paymentsByMethod,
    };
  }

  static async handleFailedPayment(reference, reason = 'Payment declined') {
    try {
      const payment = await prisma.payment.findUnique({
        where: { reference },
        include: {
          vote: {
            include: {
              contestant: true,
              contest: true,
            },
          },
        },
      });

      if (!payment) {
        throw new Error('Payment not found');
      }

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PAYMENT_STATUS.FAILED,
          metadata: {
            ...payment.metadata,
            failureReason: reason,
          },
        },
      });

      try {
        const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
        if (phoneNumber) {
          const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
          if (formattedPhone) {
            const message = `Payment Failed\n\nYour payment of GHS ${payment.amount} for ${payment.vote.contestant.name} could not be processed.\n\nReason: ${reason}\n\nReference: ${reference}\n\nPlease try again.\n\neBallot Box`;
            await smsService.sendSMS(formattedPhone, message);
            console.log(`Payment failure SMS sent to ${formattedPhone}`);
          }
        }
      } catch (smsError) {
        console.error('Failed to send payment failure SMS:', smsError.message);
      }

      return {
        success: false,
        message: 'Payment failed',
        reason,
      };
    } catch (error) {
      console.error('Error handling failed payment:', error.message);
      throw error;
    }
  }

  // ARKESEL methods remain unchanged...
  static async initializeArkeselPayment(voteId, phoneNumber) {
    const vote = await prisma.vote.findUnique({
      where: { id: voteId },
      include: {
        contest: true,
        contestant: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!vote) {
      throw new Error('Vote not found');
    }

    if (vote.status === 'COMPLETED') {
      throw new Error('Vote already paid');
    }

    const amount = vote.contest.votePrice * vote.voteCount;
    const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;
    const network = ArkeselService.detectNetwork(phoneNumber);

    const payment = await prisma.payment.create({
      data: {
        voteId,
        contestId: vote.contestId,
        userId: vote.userId,
        amount: amount,
        method: PAYMENT_METHODS.USSD,
        status: PAYMENT_STATUS.PENDING,
        reference,
        phoneNumber,
        metadata: {
          contestantName: vote.contestant.name,
          voteCount: vote.voteCount,
          network: network,
          ussdShortcode: ArkeselService.getShortcode(),
        },
      },
    });

    try {
      const formattedPhone = ArkeselService.formatPhoneNumber(phoneNumber);

      const ussdMenu = `Welcome to eBallot Box\n\n` +
        `Vote for: ${vote.contestant.name}\n` +
        `Contest: ${vote.contest.title}\n` +
        `Votes: ${vote.voteCount}\n` +
        `Amount: GHS ${amount}\n\n` +
        `Dial ${ArkeselService.getShortcode()} to complete payment.\n\n` +
        `Reference: ${reference}`;

      try {
        if (formattedPhone) {
          const message = `USSD Vote Payment\n\n` +
            `Vote for: ${vote.contestant.name}\n` +
            `Amount: GHS ${amount}\n` +
            `Reference: ${reference}\n\n` +
            `Dial ${ArkeselService.getShortcode()} on your ${network} phone to complete payment.\n\n` +
            `eBallot Box`;
          await ArkeselService.sendSMS(formattedPhone, message);
          console.log(`USSD payment SMS sent to ${formattedPhone}`);
        }
      } catch (smsError) {
        console.error('Failed to send USSD SMS:', smsError.message);
      }

      return {
        paymentId: payment.id,
        reference,
        ussdCode: ArkeselService.getShortcode(),
        network: network,
        amount: amount,
        message: ussdMenu,
      };
    } catch (error) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PAYMENT_STATUS.FAILED },
      });

      throw new Error(
        error.message || 'Failed to initialize USSD payment'
      );
    }
  }

  static async verifyArkeselPayment(reference) {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: {
        vote: {
          include: {
            contestant: true,
            contest: true,
          },
        },
      },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status === 'COMPLETED') {
      return {
        success: true,
        message: 'Payment already verified',
        payment,
      };
    }

    if (payment.method === PAYMENT_METHODS.PAYSTACK) {
      return await this.verifyPaystackPayment(reference);
    }

    return {
      success: payment.status === 'COMPLETED',
      message: payment.status === 'PENDING' 
        ? 'Payment is pending. Please complete USSD payment.' 
        : 'Payment verification result',
      payment,
    };
  }

  static async completeArkeselPayment(reference, transactionData = {}) {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: {
        vote: {
          include: {
            contestant: true,
            contest: true,
          },
        },
      },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status === 'COMPLETED') {
      return {
        success: true,
        message: 'Payment already completed',
        payment,
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          metadata: {
            ...payment.metadata,
            transactionData,
            completedAt: new Date().toISOString(),
          },
        },
      });

      const updatedVote = await tx.vote.update({
        where: { id: payment.voteId },
        data: { status: 'COMPLETED' },
      });

      const updatedContestant = await tx.contestant.update({
        where: { id: payment.vote.contestantId },
        data: {
          voteCount: {
            increment: payment.vote.voteCount,
          },
        },
      });

      return {
        payment: updatedPayment,
        vote: updatedVote,
        contestant: updatedContestant,
      };
    });

    try {
      const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
      if (phoneNumber) {
        const message = `Payment Successful!\n\n` +
          `Your ${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} have been recorded.\n\n` +
          `Amount: GHS ${payment.amount}\n` +
          `Reference: ${reference}\n\n` +
          `Thank you for voting!\n\neBallot Box`;
        
        await ArkeselService.sendSMS(phoneNumber, message);
      }
    } catch (smsError) {
      console.error('Failed to send USSD payment success SMS:', smsError.message);
    }

    return {
      success: true,
      message: 'Payment completed successfully',
      payment: result.payment,
    };
  }

  static getUSSDShortcode() {
    return ArkeselService.getShortcode();
  }
}

module.exports = PaymentService;