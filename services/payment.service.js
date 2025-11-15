// const prisma = require('../config/database');
// const axios = require('axios');
// const config = require('../config/env');
// const { PAYMENT_STATUS, PAYMENT_METHODS, USER_ROLES } = require('../config/constants');
// const smsService = require('./sms.service');
// const ArkeselService = require('./arkesel.service');
// const AppsNmobileService = require('./appsnmobile.service');

// /**
//  * Payment Service
//  */
// class PaymentService {
//   /**
//    * Initialize payment with Paystack
//    * ✅ UPDATED: Now supports both WEB and USSD payments
//    * @param {String} voteId - Vote ID
//    * @param {String} phoneNumber - Customer phone (optional, for USSD)
//    * @returns {Object} - Payment initialization data
//    */
//   static async initializePaystackPayment(voteId, phoneNumber = null) {
//     // Get vote details
//     const vote = await prisma.vote.findUnique({
//       where: { id: voteId },
//       include: {
//         contest: true,
//         contestant: {
//           select: {
//             name: true,
//           },
//         },
//       },
//     });

//     if (!vote) {
//       throw new Error('Vote not found');
//     }

//     if (vote.status === 'COMPLETED') {
//       throw new Error('Vote already paid');
//     }

//     // Generate email from phone number or use default
//     const email = phoneNumber 
//       ? `${phoneNumber.replace(/[^0-9]/g, '')}@eballotbox.voting` 
//       : 'noreply@eballotbox.voting';

//     // Calculate amount (in kobo for Paystack - multiply by 100)
//     const amount = vote.contest.votePrice * vote.voteCount * 100;

//     // Generate unique reference
//     const reference = `NFA-${Date.now()}-${voteId.substring(0, 8)}`;

//     // Create payment record
//     const payment = await prisma.payment.create({
//       data: {
//         voteId,
//         contestId: vote.contestId,
//         userId: vote.userId,
//         amount: vote.contest.votePrice * vote.voteCount,
//         method: PAYMENT_METHODS.PAYSTACK,
//         status: PAYMENT_STATUS.PENDING,
//         reference,
//         phoneNumber,
//         metadata: {
//           contestantName: vote.contestant.name,
//           voteCount: vote.voteCount,
//           initiatedVia: phoneNumber ? 'USSD' : 'WEB', // ✨ Track payment source
//         },
//       },
//     });

//     try {
//       // Initialize payment with Paystack
//       const response = await axios.post(
//         'https://api.paystack.co/transaction/initialize',
//         {
//           email,
//           amount,
//           reference,
//           channels: ['mobile_money', 'card'], // ✨ Enable both MoMo and Card
//           callback_url: config.paystack.callbackUrl, // ✅ Use existing config
//           metadata: {
//             voteId,
//             paymentId: payment.id,
//             contestId: vote.contestId,
//             contestantName: vote.contestant.name,
//             phoneNumber: phoneNumber, // ✨ Include phone for tracking
//             initiatedVia: phoneNumber ? 'USSD' : 'WEB', // ✨ Track source
//           },
//         },
//         {
//           headers: {
//             Authorization: `Bearer ${config.paystack.secretKey}`,
//             'Content-Type': 'application/json',
//           },
//         }
//       );

//       // Send SMS notification about payment initialization
//       try {
//         if (phoneNumber) {
//           const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
//           if (formattedPhone) {
//             const message = `Payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${payment.amount}\nReference: ${reference}\n\nComplete payment to confirm your votes.\n\neBallot Box`;
//             await smsService.sendSMS(formattedPhone, message);
//             console.log(`Payment initiation SMS sent to ${formattedPhone}`);
//           }
//         }
//       } catch (smsError) {
//         console.error('Failed to send payment initiation SMS:', smsError.message);
//       }

//       return {
//         paymentId: payment.id,
//         reference,
//         authorizationUrl: response.data.data.authorization_url,
//         accessCode: response.data.data.access_code,
//       };
//     } catch (error) {
//       // Update payment status to failed
//       await prisma.payment.update({
//         where: { id: payment.id },
//         data: { status: PAYMENT_STATUS.FAILED },
//       });

//       throw new Error(
//         error.response?.data?.message || 'Failed to initialize payment'
//       );
//     }
//   }


//   /**
//  * 🆕 NEW: Initialize USSD payment via AppsNmobile
//  * This replaces the broken Arkesel payment API
//  * @param {String} voteId - Vote ID
//  * @param {String} phoneNumber - Customer phone
//  * @returns {Object} - USSD payment initialization data
//  */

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

//   try {
//     // 🆕 MTN Delay Handling -- Godfrey
//     await new Promise(resolve => setTimeout(resolve, 2500));
//     const paymentResult = await AppsNmobileService.initiatePayment({
//       phoneNumber: phoneNumber,
//       amount: amount,
//       reference: reference,
//       description: `Vote ${vote.contestant.name}`,
//     });

//     await prisma.payment.update({
//       where: { id: payment.id },
//       data: {
//         metadata: {
//           ...payment.metadata,
//           appsNmobileResponse: paymentResult,
//         },
//       },
//     });

//     // 🆕 UPDATED: Send network-specific SMS with clear instructions
//     try {
//       const formattedPhone = AppsNmobileService.formatPhoneNumber(phoneNumber);
      
//       let smsMessage;
      
//       if (network === 'MTN') {
        
//         smsMessage = `Vote Payment Initiated!\n\n` +
//           `Contestant: ${vote.contestant.name}\n` +
//           `Votes: ${vote.voteCount}\n` +
//           `Amount: GHS ${amount}\n\n` +
//           `⚠️ MTN USERS:\n` +
//           `Please dial *170# on your phone.\n` +
//           `Select "Approve Transaction" and enter your MoMo PIN to complete payment.\n\n` +
//           `Ref: ${reference.substring(0, 20)}\n\n` +
//           `eBallot Box`;
//       } else if (network === 'VOD') {
       
//         smsMessage = `Vote Payment Initiated!\n\n` +
//           `Contestant: ${vote.contestant.name}\n` +
//           `Votes: ${vote.voteCount}\n` +
//           `Amount: GHS ${amount}\n\n` +
//           `A payment prompt has been sent to your Vodafone Cash.\n` +
//           `Please enter your PIN to approve.\n\n` +
//           `Ref: ${reference.substring(0, 20)}\n\n` +
//           `eBallot Box`;
//       } else {
   
//         smsMessage = `Vote Payment Initiated!\n\n` +
//           `Contestant: ${vote.contestant.name}\n` +
//           `Votes: ${vote.voteCount}\n` +
//           `Amount: GHS ${amount}\n\n` +
//           `Please approve the payment prompt on your ${network} phone.\n\n` +
//           `Ref: ${reference.substring(0, 20)}\n\n` +
//           `eBallot Box`;
//       }
      
//       await smsService.sendSMS(formattedPhone, smsMessage);
//       console.log(`USSD payment SMS sent to ${formattedPhone} (${network})`);
//     } catch (smsError) {
//       console.error('Failed to send USSD SMS:', smsError.message);
//     }

//     return {
//       paymentId: payment.id,
//       reference,
//       network: network,
//       amount: amount,
//       message: paymentResult.message,
//       userInstruction: paymentResult.userInstruction,
//       success: paymentResult.success,
//     };

//   } catch (error) {
//     await prisma.payment.update({
//       where: { id: payment.id },
//       data: { 
//         status: PAYMENT_STATUS.FAILED,
//         metadata: { ...payment.metadata, error: error.message },
//       },
//     });
//     throw new Error(error.message || 'Failed to initialize USSD payment');
//   }
// }


//   /**
//    * Complete USSD payment -- Godfrey
//    */
//   static async completeUSSDPayment(reference, callbackData = {}) {
//     const payment = await prisma.payment.findUnique({
//       where: { reference },
//       include: { vote: { include: { contestant: true, contest: true } } },
//     });

//     if (!payment) throw new Error('Payment not found');
//     if (payment.status === 'COMPLETED') {
//       return { success: true, message: 'Payment already completed', payment };
//     }

//     const result = await prisma.$transaction(async (tx) => {
//       const updatedPayment = await tx.payment.update({
//         where: { id: payment.id },
//         data: {
//           status: 'COMPLETED',
//           metadata: {
//             ...payment.metadata,
//             appsNmobileCallback: callbackData,
//             completedAt: new Date().toISOString(),
//           },
//         },
//       });

//       const updatedVote = await tx.vote.update({
//         where: { id: payment.voteId },
//         data: { status: 'COMPLETED' },
//       });

//       const updatedContestant = await tx.contestant.update({
//         where: { id: payment.vote.contestantId },
//         data: { voteCount: { increment: payment.vote.voteCount } },
//       });

//       return { payment: updatedPayment, vote: updatedVote, contestant: updatedContestant };
//     });

//     return { success: true, message: 'Payment completed successfully', payment: result.payment, vote: result.vote };
//   }

//   /**
//    * Handle AppsNmobile callback -- Godfrey
//    */
//   static async handleAppsNmobileCallback(callbackData) {
//     const processedCallback = AppsNmobileService.processCallback(callbackData);
//     const { success, transactionRef, status, description } = processedCallback;

//     if (success) {
//       return await this.completeUSSDPayment(transactionRef, callbackData);
//     } else {
//       const payment = await prisma.payment.findUnique({ where: { reference: transactionRef } });
//       if (payment) {
//         await prisma.payment.update({
//           where: { id: payment.id },
//           data: {
//             status: PAYMENT_STATUS.FAILED,
//             metadata: {
//               ...payment.metadata,
//               failureReason: description,
//               failureStatus: status,
//               appsNmobileCallback: callbackData,
//             },
//           },
//         });
//       }
//       return { success: false, message: description || 'Payment failed', status: status };
//     }
//   }

//   /**
//    * Verify USSD payment -- Godfrey
//    */
//   static async verifyUSSDPayment(reference) {
//     const payment = await prisma.payment.findUnique({
//       where: { reference },
//       include: { vote: { include: { contestant: true, contest: true } } },
//     });

//     if (!payment) throw new Error('Payment not found');
//     if (payment.status === 'COMPLETED') {
//       return { success: true, message: 'Payment already verified', payment };
//     }

//     const statusResult = await AppsNmobileService.checkTransactionStatus(reference);
//     const isSuccess = statusResult.status?.startsWith('000');

//     if (isSuccess) {
//       return await this.completeUSSDPayment(reference, statusResult.data);
//     } else {
//       return { success: false, message: 'Payment is pending or failed', status: statusResult.status, payment };
//     }
//   }


//   //  /**
//   //  * 🆕 Complete USSD payment after AppsNmobile callback
//   //  * @param {String} reference - Payment reference
//   //  * @param {Object} callbackData - Callback data from AppsNmobile
//   //  * @returns {Object} - Completion result
//   //  */
//   // static async completeUSSDPayment(reference, callbackData = {}) {
//   //   console.log('🎉 Completing USSD payment:', reference);
    
//   //   const payment = await prisma.payment.findUnique({
//   //     where: { reference },
//   //     include: {
//   //       vote: {
//   //         include: {
//   //           contestant: true,
//   //           contest: true,
//   //         },
//   //       },
//   //     },
//   //   });

//   //   if (!payment) {
//   //     throw new Error('Payment not found');
//   //   }

//   //   if (payment.status === 'COMPLETED') {
//   //     return {
//   //       success: true,
//   //       message: 'Payment already completed',
//   //       payment,
//   //     };
//   //   }

//   //   // Update payment and vote in transaction
//   //   const result = await prisma.$transaction(async (tx) => {
//   //     const updatedPayment = await tx.payment.update({
//   //       where: { id: payment.id },
//   //       data: {
//   //         status: 'COMPLETED',
//   //         metadata: {
//   //           ...payment.metadata,
//   //           appsNmobileCallback: callbackData,
//   //           completedAt: new Date().toISOString(),
//   //         },
//   //       },
//   //     });

//   //     const updatedVote = await tx.vote.update({
//   //       where: { id: payment.voteId },
//   //       data: { status: 'COMPLETED' },
//   //     });

//   //     const updatedContestant = await tx.contestant.update({
//   //       where: { id: payment.vote.contestantId },
//   //       data: {
//   //         voteCount: {
//   //           increment: payment.vote.voteCount,
//   //         },
//   //       },
//   //     });

//   //     return {
//   //       payment: updatedPayment,
//   //       vote: updatedVote,
//   //       contestant: updatedContestant,
//   //     };
//   //   });

//   //   console.log('✅ Payment completed and vote counted!');

//   //   // Send success SMS
//   //   try {
//   //     const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
//   //     if (phoneNumber) {
//   //       const message = `Payment Successful!\n\n` +
//   //         `Your ${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} have been recorded.\n\n` +
//   //         `Amount: GHS ${payment.amount}\n` +
//   //         `Reference: ${reference}\n\n` +
//   //         `Thank you for voting!\n\neBallot Box`;
        
//   //       await smsService.sendSMS(phoneNumber, message);
//   //     }
//   //   } catch (smsError) {
//   //     console.error('Failed to send USSD payment success SMS:', smsError.message);
//   //   }

//   //   return {
//   //     success: true,
//   //     message: 'Payment completed successfully',
//   //     payment: result.payment,
//   //     vote: result.vote,
//   //   };
//   // }

//   /**
//  * 🆕 NEW: Complete USSD payment after AppsNmobile callback
//  * @param {String} reference - Payment reference
//  * @param {Object} callbackData - Callback data from AppsNmobile
//  * @returns {Object} - Completion result
//  */
// // static async completeUSSDPayment(reference, callbackData = {}) {
// //   console.log('🎉 Completing USSD payment:', reference);
  
// //   const payment = await prisma.payment.findUnique({
// //     where: { reference },
// //     include: {
// //       vote: {
// //         include: {
// //           contestant: true,
// //           contest: true,
// //         },
// //       },
// //     },
// //   });

// //   if (!payment) {
// //     throw new Error('Payment not found');
// //   }

// //   if (payment.status === 'COMPLETED') {
// //     return {
// //       success: true,
// //       message: 'Payment already completed',
// //       payment,
// //     };
// //   }

// //   // Update payment and vote in transaction
// //   const result = await prisma.$transaction(async (tx) => {
// //     const updatedPayment = await tx.payment.update({
// //       where: { id: payment.id },
// //       data: {
// //         status: 'COMPLETED',
// //         metadata: {
// //           ...payment.metadata,
// //           appsNmobileCallback: callbackData,
// //           completedAt: new Date().toISOString(),
// //         },
// //       },
// //     });

// //     const updatedVote = await tx.vote.update({
// //       where: { id: payment.voteId },
// //       data: { status: 'COMPLETED' },
// //     });

// //     const updatedContestant = await tx.contestant.update({
// //       where: { id: payment.vote.contestantId },
// //       data: {
// //         voteCount: {
// //           increment: payment.vote.voteCount,
// //         },
// //       },
// //     });

// //     return {
// //       payment: updatedPayment,
// //       vote: updatedVote,
// //       contestant: updatedContestant,
// //     };
// //   });

// //   console.log('✅ Payment completed and vote counted!');

// //   // Send success SMS
// //   try {
// //     const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
// //     if (phoneNumber) {
// //       const message = `Payment Successful!\n\n` +
// //         `Your ${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} have been recorded.\n\n` +
// //         `Amount: GHS ${payment.amount}\n` +
// //         `Reference: ${reference}\n\n` +
// //         `Thank you for voting!\n\neBallot Box`;
      
// //       await smsService.sendSMS(phoneNumber, message);
// //     }
// //   } catch (smsError) {
// //     console.error('Failed to send USSD payment success SMS:', smsError.message);
// //   }

// //   return {
// //     success: true,
// //     message: 'Payment completed successfully',
// //     payment: result.payment,
// //     vote: result.vote,
// //   };
// // }


//   // /**
//   //  * 🆕 Verify USSD payment (AppsNmobile)
//   //  * @param {String} reference - Payment reference
//   //  * @returns {Object} - Payment verification result
//   //  */
//   // static async verifyUSSDPayment(reference) {
//   //   console.log('=== USSD PAYMENT VERIFICATION START ===');
//   //   console.log('Reference:', reference);

//   //   const payment = await prisma.payment.findUnique({
//   //     where: { reference },
//   //     include: {
//   //       vote: {
//   //         include: {
//   //           contestant: true,
//   //           contest: true,
//   //         },
//   //       },
//   //     },
//   //   });

//   //   if (!payment) {
//   //     throw new Error('Payment not found');
//   //   }

//   //   // Check if already completed
//   //   if (payment.status === 'COMPLETED') {
//   //     return {
//   //       success: true,
//   //       message: 'Payment already verified',
//   //       payment,
//   //     };
//   //   }

//   //   try {
//   //     // Check transaction status with AppsNmobile
//   //     const statusResult = await AppsNmobileService.checkTransactionStatus(reference);
      
//   //     console.log('AppsNmobile status check result:', statusResult);

//   //     // Check if payment was successful (status code 000 means success)
//   //     const isSuccess = statusResult.status?.startsWith('000');

//   //     if (isSuccess) {
//   //       // Complete the payment
//   //       return await this.completeUSSDPayment(reference, statusResult.data);
//   //     } else {
//   //       return {
//   //         success: false,
//   //         message: 'Payment is still pending or failed',
//   //         status: statusResult.status,
//   //         payment,
//   //       };
//   //     }

//   //   } catch (error) {
//   //     console.error('USSD payment verification error:', error);
//   //     throw error;
//   //   }
//   // }

// //   /**
// //  * 🆕 NEW: Verify USSD payment status
// //  * @param {String} reference - Payment reference
// //  * @returns {Object} - Verification result
// //  */
// // static async verifyUSSDPayment(reference) {
// //   console.log('🔍 Verifying USSD payment:', reference);

// //   const payment = await prisma.payment.findUnique({
// //     where: { reference },
// //     include: {
// //       vote: {
// //         include: {
// //           contestant: true,
// //           contest: true,
// //         },
// //       },
// //     },
// //   });

// //   if (!payment) {
// //     throw new Error('Payment not found');
// //   }

// //   // Check if already completed
// //   if (payment.status === 'COMPLETED') {
// //     return {
// //       success: true,
// //       message: 'Payment already verified',
// //       payment,
// //     };
// //   }

// //   try {
// //     // Check transaction status with AppsNmobile
// //     const statusResult = await AppsNmobileService.checkTransactionStatus(reference);
    
// //     console.log('AppsNmobile status result:', statusResult);

// //     // Check if payment was successful (status code 000 means success)
// //     const isSuccess = statusResult.status?.startsWith('000');

// //     if (isSuccess) {
// //       // Complete the payment
// //       return await this.completeUSSDPayment(reference, statusResult.data);
// //     } else {
// //       return {
// //         success: false,
// //         message: 'Payment is pending or failed',
// //         status: statusResult.status,
// //         payment,
// //       };
// //     }

// //   } catch (error) {
// //     console.error('USSD payment verification error:', error);
// //     throw error;
// //   }
// // }

// // ============================================================================
// // END OF NEW METHODS - Add the above methods to your PaymentService class
// // ============================================================================


//   /**
//    * Verify Paystack payment
//    * @param {String} reference - Payment reference
//    * @returns {Object} - Payment verification result
//    */
//   static async verifyPaystackPayment(reference) {
//     try {
//       console.log('=== PAYMENT VERIFICATION START ===');
//       console.log('Reference received:', reference);

//       // Validate reference
//       if (!reference || typeof reference !== 'string') {
//         console.error('Invalid reference format');
//         throw new Error('Invalid reference format');
//       }

//       // Find payment in database
//       console.log('Looking up payment in database...');
//       const payment = await prisma.payment.findUnique({
//         where: { reference },
//         include: {
//           vote: { 
//             include: { 
//               contestant: true, 
//               contest: true 
//             } 
//           },
//         },
//       });

//       if (!payment) {
//         console.error('Payment not found for reference:', reference);
//         throw new Error(`Payment not found for reference: ${reference}`);
//       }

//       console.log('Payment found:', {
//         id: payment.id,
//         status: payment.status,
//         amount: payment.amount,
//         voteId: payment.voteId,
//       });

//       // Check if already completed (idempotency)
//       if (payment.status === 'COMPLETED') {
//         console.log('Payment already verified (idempotent)');
//         return {
//           success: true,
//           message: 'Payment already verified',
//           payment: {
//             id: payment.id,
//             reference: payment.reference,
//             status: payment.status,
//             amount: payment.amount,
//           },
//         };
//       }

//       // Call Paystack API
//       console.log('Calling Paystack API...');
//       if (!config.paystack.secretKey) {
//         throw new Error('PAYSTACK_SECRET_KEY not configured in environment');
//       }

//       const response = await axios.get(
//         `https://api.paystack.co/transaction/verify/${reference}`,
//         {
//           headers: {
//             Authorization: `Bearer ${config.paystack.secretKey}`,
//           },
//         }
//       );

//       console.log('Paystack response received');
//       const data = response.data?.data;

//       if (!data) {
//         console.error('Invalid Paystack response structure');
//         throw new Error('Invalid Paystack response');
//       }

//       const { status, amount: amountMinor } = data;

//       // Verify payment status
//       if (status !== 'success') {
//         console.error('Paystack payment status is not success:', status);
//         throw new Error(`Payment status is ${status}, expected success`);
//       }

//       // Verify amount matches
//       const expectedMinor = Math.round((payment.amount || 0) * 100);
//       if (Number(amountMinor) !== expectedMinor) {
//         console.error('Amount mismatch!');
//         throw new Error(
//           `Amount mismatch: expected ${expectedMinor}, got ${amountMinor}`
//         );
//       }

//       // Check vote exists
//       if (!payment.vote) {
//         console.error('Vote not found for payment');
//         throw new Error('Associated vote not found');
//       }

//       // Update payment and vote in transaction
//       console.log('Starting transaction to update records...');
//       const result = await prisma.$transaction(async (tx) => {
//         // Update payment
//         const updatedPayment = await tx.payment.update({
//           where: { id: payment.id },
//           data: {
//             status: 'COMPLETED',
//             metadata: {
//               ...payment.metadata,
//               paystackResponse: data,
//             },
//           },
//         });

//         // Update vote
//         const updatedVote = await tx.vote.update({
//           where: { id: payment.voteId },
//           data: { status: 'COMPLETED' },
//         });

//         // Update contestant vote count
//         const updatedContestant = await tx.contestant.update({
//           where: { id: payment.vote.contestantId },
//           data: {
//             voteCount: {
//               increment: payment.vote.voteCount,
//             },
//           },
//         });

//         return {
//           payment: updatedPayment,
//           vote: updatedVote,
//           contestant: updatedContestant,
//         };
//       });

//       console.log('=== PAYMENT VERIFICATION SUCCESS ===');

//       // Send payment success SMS notification
//       try {
//         const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
//         if (phoneNumber) {
//           const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
//           if (formattedPhone) {
//             const voterName = payment.vote.voterName || 'Valued Voter';
//             const message = `🎉 Payment Successful!\n\nThank you ${voterName}! Your payment of GHS ${payment.amount} has been confirmed.\n\n${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} in ${payment.vote.contest.title} have been recorded.\n\nReference: ${reference}\n\neBallot Box`;
//             await smsService.sendSMS(formattedPhone, message);
//             console.log(`Payment success SMS sent to ${formattedPhone}`);
//           }
//         }
//       } catch (smsError) {
//         console.error('Failed to send payment success SMS:', smsError.message);
//         // Don't throw error - SMS failure shouldn't block verification
//       }

//       return {
//         success: true,
//         message: 'Payment verified successfully',
//         payment: {
//           id: result.payment.id,
//           reference: result.payment.reference,
//           status: result.payment.status,
//           amount: result.payment.amount,
//         },
//         vote: {
//           id: result.vote.id,
//           status: result.vote.status,
//           voteCount: result.vote.voteCount,
//         },
//       };
//     } catch (error) {
//       console.error('=== PAYMENT VERIFICATION ERROR ===');
//       console.error('Error message:', error.message);
//       console.error('Error stack:', error.stack);

//       if (error.response) {
//         console.error('Paystack API error:', {
//           status: error.response.status,
//           data: error.response.data,
//         });
//       }

//       throw error;
//     }
//   }


//   //  /**
//   //  * 🆕 Handle AppsNmobile payment callback
//   //  * This is called when AppsNmobile sends payment status
//   //  * @param {Object} callbackData - Callback payload
//   //  * @returns {Object} - Processing result
//   //  */
//   // static async handleAppsNmobileCallback(callbackData) {
//   //   try {
//   //     console.log('📥 Received AppsNmobile callback:', callbackData);

//   //     // Process callback using AppsNmobile service
//   //     const processedCallback = AppsNmobileService.processCallback(callbackData);
      
//   //     const { success, transactionRef, status, description } = processedCallback;

//   //     if (success) {
//   //       // Payment successful - complete the payment
//   //       const result = await this.completeUSSDPayment(transactionRef, callbackData);
//   //       return result;
//   //     } else {
//   //       // Payment failed - update payment status
//   //       const payment = await prisma.payment.findUnique({
//   //         where: { reference: transactionRef },
//   //       });

//   //       if (payment) {
//   //         await prisma.payment.update({
//   //           where: { id: payment.id },
//   //           data: {
//   //             status: PAYMENT_STATUS.FAILED,
//   //             metadata: {
//   //               ...payment.metadata,
//   //               failureReason: description,
//   //               failureStatus: status,
//   //               appsNmobileCallback: callbackData,
//   //             },
//   //           },
//   //         });
//   //       }

//   //       return {
//   //         success: false,
//   //         message: description || 'Payment failed',
//   //         status: status,
//   //       };
//   //     }

//   //   } catch (error) {
//   //     console.error('❌ Callback handling error:', error);
//   //     throw error;
//   //   }
//   // }

// //   /**
// //  * 🆕 NEW: Handle AppsNmobile payment callback
// //  * @param {Object} callbackData - Callback payload
// //  * @returns {Object} - Processing result
// //  */
// // static async handleAppsNmobileCallback(callbackData) {
// //   try {
// //     console.log('📥 Received AppsNmobile callback:', callbackData);

// //     // Process callback
// //     const processedCallback = AppsNmobileService.processCallback(callbackData);
    
// //     const { success, transactionRef, status, description } = processedCallback;

// //     if (success) {
// //       // Payment successful - complete the payment
// //       const result = await this.completeUSSDPayment(transactionRef, callbackData);
// //       return result;
// //     } else {
// //       // Payment failed - update payment status
// //       const payment = await prisma.payment.findUnique({
// //         where: { reference: transactionRef },
// //       });

// //       if (payment) {
// //         await prisma.payment.update({
// //           where: { id: payment.id },
// //           data: {
// //             status: PAYMENT_STATUS.FAILED,
// //             metadata: {
// //               ...payment.metadata,
// //               failureReason: description,
// //               failureStatus: status,
// //               appsNmobileCallback: callbackData,
// //             },
// //           },
// //         });
// //       }

// //       return {
// //         success: false,
// //         message: description || 'Payment failed',
// //         status: status,
// //       };
// //     }

// //   } catch (error) {
// //     console.error('❌ Callback handling error:', error);
// //     throw error;
// //   }
// // }


//   /**
//    * Get payment by ID
//    * @param {String} id - Payment ID
//    * @returns {Object} - Payment details
//    */
//   static async getPaymentById(id) {
//     const payment = await prisma.payment.findUnique({
//       where: { id },
//       include: {
//         vote: {
//           include: {
//             contestant: {
//               select: {
//                 id: true,
//                 name: true,
//                 contestantCode: true,
//               },
//             },
//             contest: {
//               select: {
//                 id: true,
//                 title: true,
//                 votePrice: true,
//               },
//             },
//           },
//         },
//       },
//     });

//     if (!payment) {
//       throw new Error('Payment not found');
//     }

//     return payment;
//   }

//   /**
//    * Get payments for a contest with pagination
//    * @param {String} contestId - Contest ID
//    * @param {String} userId - User ID (for ownership check)
//    * @param {String} userRole - User role
//    * @param {Object} filters - Filter options (status, method, page, pageSize)
//    * @returns {Object} - Payments and pagination info
//    */
//   static async getContestPayments(contestId, userId, userRole, filters = {}) {
//     // Super Admin can view all contests, others need ownership
//     if (userRole !== USER_ROLES.SUPER_ADMIN) {
//       const contest = await prisma.contest.findFirst({
//         where: {
//           id: contestId,
//           userId,
//         },
//       });

//       if (!contest) {
//         throw new Error('Contest not found or you do not have access');
//       }
//     }

//     const { status, method, page = 1, pageSize = 20 } = filters;
//     const skip = (page - 1) * pageSize;
//     const take = parseInt(pageSize);

//     const where = {
//       contestId,
//       ...(status && { status }),
//       ...(method && { method }),
//     };

//     const [payments, total] = await Promise.all([
//       prisma.payment.findMany({
//         where,
//         include: {
//           vote: {
//             include: {
//               contestant: {
//                 select: {
//                   name: true,
//                   contestantCode: true,
//                 },
//               },
//             },
//           },
//         },
//         orderBy: { createdAt: 'desc' },
//         skip,
//         take,
//       }),
//       prisma.payment.count({ where }),
//     ]);

//     return {
//       payments,
//       pagination: {
//         page: parseInt(page),
//         pageSize: take,
//         total,
//         totalPages: Math.ceil(total / take),
//       },
//     };
//   }

//   /**
//    * Get payment statistics
//    * @param {String} contestId - Contest ID
//    * @param {String} userId - User ID (for ownership check)
//    * @param {String} userRole - User role
//    * @returns {Object} - Payment statistics
//    */
//   static async getPaymentStats(contestId, userId, userRole) {
//     // Super Admin can view all contests, others need ownership
//     if (userRole !== USER_ROLES.SUPER_ADMIN) {
//       const contest = await prisma.contest.findFirst({
//         where: {
//           id: contestId,
//           userId,
//         },
//       });

//       if (!contest) {
//         throw new Error('Contest not found or you do not have access');
//       }
//     }

//     const stats = await prisma.payment.aggregate({
//       where: {
//         contestId,
//         status: PAYMENT_STATUS.COMPLETED,
//       },
//       _sum: { amount: true },
//       _count: true,
//     });

//     const paymentsByMethod = await prisma.payment.groupBy({
//       by: ['method'],
//       where: {
//         contestId,
//         status: PAYMENT_STATUS.COMPLETED,
//       },
//       _sum: { amount: true },
//       _count: true,
//     });

//     return {
//       totalRevenue: stats._sum.amount || 0,
//       totalPayments: stats._count,
//       paymentsByMethod,
//     };
//   }

//   /**
//    * Handle failed payment
//    * @param {String} reference - Payment reference
//    * @param {String} reason - Failure reason
//    */
//   static async handleFailedPayment(reference, reason = 'Payment declined') {
//     try {
//       const payment = await prisma.payment.findUnique({
//         where: { reference },
//         include: {
//           vote: {
//             include: {
//               contestant: true,
//               contest: true,
//             },
//           },
//         },
//       });

//       if (!payment) {
//         throw new Error('Payment not found');
//       }

//       // Update payment status
//       await prisma.payment.update({
//         where: { id: payment.id },
//         data: {
//           status: PAYMENT_STATUS.FAILED,
//           metadata: {
//             ...payment.metadata,
//             failureReason: reason,
//           },
//         },
//       });

//       // Send failure notification SMS
//       try {
//         const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
//         if (phoneNumber) {
//           const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
//           if (formattedPhone) {
//             const message = `Payment Failed\n\nYour payment of GHS ${payment.amount} for ${payment.vote.contestant.name} could not be processed.\n\nReason: ${reason}\n\nReference: ${reference}\n\nPlease try again.\n\neBallot Box`;
//             await smsService.sendSMS(formattedPhone, message);
//             console.log(`Payment failure SMS sent to ${formattedPhone}`);
//           }
//         }
//       } catch (smsError) {
//         console.error('Failed to send payment failure SMS:', smsError.message);
//       }

//       return {
//         success: false,
//         message: 'Payment failed',
//         reason,
//       };
//     } catch (error) {
//       console.error('Error handling failed payment:', error.message);
//       throw error;
//     }
//   }

//   /**
//    * ============================================
//    * ARKESEL USSD PAYMENT METHODS
//    * ============================================
//    */

//   /**
//    * Initialize USSD payment via Arkesel
//    * @param {String} voteId - Vote ID
//    * @param {String} phoneNumber - Customer phone
//    * @returns {Object} - USSD payment initialization data
//    */
//   static async initializeArkeselPayment(voteId, phoneNumber) {
//     // Get vote details
//     const vote = await prisma.vote.findUnique({
//       where: { id: voteId },
//       include: {
//         contest: true,
//         contestant: {
//           select: {
//             name: true,
//           },
//         },
//       },
//     });

//     if (!vote) {
//       throw new Error('Vote not found');
//     }

//     if (vote.status === 'COMPLETED') {
//       throw new Error('Vote already paid');
//     }

//     // Calculate amount
//     const amount = vote.contest.votePrice * vote.voteCount;

//     // Generate unique reference
//     const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;

//     // Detect network
//     const network = ArkeselService.detectNetwork(phoneNumber);

//     // Create payment record
//     const payment = await prisma.payment.create({
//       data: {
//         voteId,
//         contestId: vote.contestId,
//         userId: vote.userId,
//         amount: amount,
//         method: PAYMENT_METHODS.USSD,
//         status: PAYMENT_STATUS.PENDING,
//         reference,
//         phoneNumber,
//         metadata: {
//           contestantName: vote.contestant.name,
//           voteCount: vote.voteCount,
//           network: network,
//           ussdShortcode: ArkeselService.getShortcode(),
//         },
//       },
//     });

//     try {
//       // Format phone number
//       const formattedPhone = ArkeselService.formatPhoneNumber(phoneNumber);

//       // Generate USSD menu
//       const ussdMenu = `Welcome to eBallot Box\n\n` +
//         `Vote for: ${vote.contestant.name}\n` +
//         `Contest: ${vote.contest.title}\n` +
//         `Votes: ${vote.voteCount}\n` +
//         `Amount: GHS ${amount}\n\n` +
//         `Dial ${ArkeselService.getShortcode()} to complete payment.\n\n` +
//         `Reference: ${reference}`;

//       // Send SMS with USSD instructions
//       try {
//         if (formattedPhone) {
//           const message = `USSD Vote Payment\n\n` +
//             `Vote for: ${vote.contestant.name}\n` +
//             `Amount: GHS ${amount}\n` +
//             `Reference: ${reference}\n\n` +
//             `Dial ${ArkeselService.getShortcode()} on your ${network} phone to complete payment.\n\n` +
//             `eBallot Box`;
//           await ArkeselService.sendSMS(formattedPhone, message);
//           console.log(`USSD payment SMS sent to ${formattedPhone}`);
//         }
//       } catch (smsError) {
//         console.error('Failed to send USSD SMS:', smsError.message);
//       }

//       return {
//         paymentId: payment.id,
//         reference,
//         ussdCode: ArkeselService.getShortcode(),
//         network: network,
//         amount: amount,
//         message: ussdMenu,
//       };
//     } catch (error) {
//       // Update payment status to failed
//       await prisma.payment.update({
//         where: { id: payment.id },
//         data: { status: PAYMENT_STATUS.FAILED },
//       });

//       throw new Error(
//         error.message || 'Failed to initialize USSD payment'
//       );
//     }
//   }

//   /**
//    * Verify USSD payment
//    * ✅ UPDATED: Now supports Paystack payments initiated via USSD
//    * @param {String} reference - Payment reference
//    * @returns {Object} - Payment verification result
//    */
//   static async verifyArkeselPayment(reference) {
//     const payment = await prisma.payment.findUnique({
//       where: { reference },
//       include: {
//         vote: {
//           include: {
//             contestant: true,
//             contest: true,
//           },
//         },
//       },
//     });

//     if (!payment) {
//       throw new Error('Payment not found');
//     }

//     // Check if already completed
//     if (payment.status === 'COMPLETED') {
//       return {
//         success: true,
//         message: 'Payment already verified',
//         payment,
//       };
//     }

//     // ✨ NEW: If payment is via Paystack (USSD-initiated), use Paystack verification
//     if (payment.method === PAYMENT_METHODS.PAYSTACK) {
//       return await this.verifyPaystackPayment(reference);
//     }

//     // For pure USSD payments, return current status
//     return {
//       success: payment.status === 'COMPLETED',
//       message: payment.status === 'PENDING' 
//         ? 'Payment is pending. Please complete USSD payment.' 
//         : 'Payment verification result',
//       payment,
//     };
//   }

//   /**
//    * Complete USSD payment (called by webhook or manual confirmation)
//    * @param {String} reference - Payment reference
//    * @param {Object} transactionData - Transaction details
//    * @returns {Object} - Completion result
//    */
//   static async completeArkeselPayment(reference, transactionData = {}) {
//     const payment = await prisma.payment.findUnique({
//       where: { reference },
//       include: {
//         vote: {
//           include: {
//             contestant: true,
//             contest: true,
//           },
//         },
//       },
//     });

//     if (!payment) {
//       throw new Error('Payment not found');
//     }

//     if (payment.status === 'COMPLETED') {
//       return {
//         success: true,
//         message: 'Payment already completed',
//         payment,
//       };
//     }

//     // Update payment and vote in transaction
//     const result = await prisma.$transaction(async (tx) => {
//       const updatedPayment = await tx.payment.update({
//         where: { id: payment.id },
//         data: {
//           status: 'COMPLETED',
//           metadata: {
//             ...payment.metadata,
//             transactionData,
//             completedAt: new Date().toISOString(),
//           },
//         },
//       });

//       const updatedVote = await tx.vote.update({
//         where: { id: payment.voteId },
//         data: { status: 'COMPLETED' },
//       });

//       const updatedContestant = await tx.contestant.update({
//         where: { id: payment.vote.contestantId },
//         data: {
//           voteCount: {
//             increment: payment.vote.voteCount,
//           },
//         },
//       });

//       return {
//         payment: updatedPayment,
//         vote: updatedVote,
//         contestant: updatedContestant,
//       };
//     });

//     // Send success SMS
//     try {
//       const phoneNumber = payment.phoneNumber || payment.vote.voterPhone;
//       if (phoneNumber) {
//         const message = `Payment Successful!\n\n` +
//           `Your ${payment.vote.voteCount} vote(s) for ${payment.vote.contestant.name} have been recorded.\n\n` +
//           `Amount: GHS ${payment.amount}\n` +
//           `Reference: ${reference}\n\n` +
//           `Thank you for voting!\n\neBallot Box`;
        
//         await ArkeselService.sendSMS(phoneNumber, message);
//       }
//     } catch (smsError) {
//       console.error('Failed to send USSD payment success SMS:', smsError.message);
//     }

//     return {
//       success: true,
//       message: 'Payment completed successfully',
//       payment: result.payment,
//     };
//   }

//   /**
//    * Get USSD shortcode
//    * @returns {String} - USSD shortcode
//    */
//   static getUSSDShortcode() {
//     return ArkeselService.getShortcode();
//   }
// }

// module.exports = PaymentService;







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
   * @param {String} voteId - Vote ID
   * @param {String} phoneNumber - Customer phone (optional, for USSD)
   * @returns {Object} - Payment initialization data
   */
  static async initializePaystackPayment(voteId, phoneNumber = null) {
    // Get vote details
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

    // Generate email from phone number or use default
    const email = phoneNumber 
      ? `${phoneNumber.replace(/[^0-9]/g, '')}@eballotbox.voting` 
      : 'noreply@eballotbox.voting';

    // Calculate amount (in kobo for Paystack - multiply by 100)
    const amount = vote.contest.votePrice * vote.voteCount * 100;

    // Generate unique reference
    const reference = `NFA-${Date.now()}-${voteId.substring(0, 8)}`;

    // Create payment record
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
      // Initialize payment with Paystack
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

      // Send SMS notification about payment initialization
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
      // Update payment status to failed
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
   * 🔥 CRITICAL FIX: Initialize USSD payment via AppsNmobile
   * This version implements the async background thread model from the flowchart
   * @param {String} voteId - Vote ID
   * @param {String} phoneNumber - Customer phone
   * @returns {Object} - USSD payment initialization data
   */
  static async initializeUSSDPayment(voteId, phoneNumber) {
    console.log('🆕 Initializing USSD payment with AppsNmobile...');
    
    // ========== SYNC: Obtain all necessary parameters ==========
    const vote = await prisma.vote.findUnique({
      where: { id: voteId },
      include: {
        contest: true,
        contestant: { select: { name: true } },
      },
    });

    if (!vote) throw new Error('Vote not found');
    if (vote.status === 'COMPLETED') throw new Error('Vote already paid');

    const amount = vote.contest.votePrice * vote.voteCount;
    const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;
    const network = AppsNmobileService.detectNetwork(phoneNumber);

    // Create payment record immediately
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
          initiatedVia: 'USSD',
          paymentGateway: 'AppsNmobile',
        },
      },
    });

    // ========== ASYNC: Start Background Thread ==========
    // This runs in the background and doesn't block the response
    setImmediate(async () => {
      try {
        console.log('🔄 Background thread started for payment:', reference);
        
        // Network-specific delay (MTN requires wait)
        if (network === 'MTN') {
          const delay = 3000 + Math.floor(Math.random() * 500); // 3-3.5s
          console.log(`⏳ MTN detected - waiting ${delay}ms before API call...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

        // Send payment request to AppsNmobile
        console.log('📤 Sending payment request to AppsNmobile...');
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
              backgroundThreadCompleted: true,
              completedAt: new Date().toISOString(),
            },
          },
        });

        console.log('✅ Background payment request completed:', paymentResult.success);

        // Send network-specific SMS
        try {
          const formattedPhone = AppsNmobileService.formatPhoneNumber(phoneNumber);
          
          let smsMessage;
          
          if (network === 'MTN') {
            smsMessage = `Vote Payment Initiated!\n\n` +
              `Contestant: ${vote.contestant.name}\n` +
              `Votes: ${vote.voteCount}\n` +
              `Amount: GHS ${amount}\n\n` +
              `⚠️ MTN USERS:\n` +
              `Please dial *170# on your phone.\n` +
              `Select "Approve Transaction" and enter your MoMo PIN to complete payment.\n\n` +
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
        
        // Update payment with error
        await prisma.payment.update({
          where: { id: payment.id },
          data: { 
            status: PAYMENT_STATUS.FAILED,
            metadata: { 
              ...payment.metadata, 
              backgroundError: error.message,
              backgroundThreadCompleted: false,
            },
          },
        });
      }
    });

    // ========== SYNC: Return Immediate Response ==========
    // This returns immediately while background processing continues
    console.log('✅ Returning immediate response - USSD session will end');
    
    return {
      paymentId: payment.id,
      reference,
      network: network,
      amount: amount,
      message: network === 'MTN' 
        ? 'Payment initiated. Please dial *170# to approve the transaction.'
        : 'Payment initiated. Check your phone for the payment prompt.',
      userInstruction: network === 'MTN' 
        ? 'Dial *170# and enter your MoMo PIN to approve payment'
        : 'Check your phone and enter your MoMo PIN to approve payment',
      success: true,
    };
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
   * @param {String} reference - Payment reference
   * @returns {Object} - Payment verification result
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

  /**
   * Get payment by ID
   * @param {String} id - Payment ID
   * @returns {Object} - Payment details
   */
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

  /**
   * Get payments for a contest with pagination
   */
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

  /**
   * Get payment statistics
   */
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

  /**
   * Handle failed payment
   */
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

  /**
   * ARKESEL USSD PAYMENT METHODS
   */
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