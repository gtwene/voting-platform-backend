// const prisma = require('../config/database');
// const axios = require('axios');
// const config = require('../config/env');
// const { PAYMENT_STATUS, PAYMENT_METHODS, USER_ROLES } = require('../config/constants');
// const smsService = require('./sms.service');
// const ArkeselService = require('./arkesel.service');

// /**
//  * Payment Service
//  */
// class PaymentService {
//   /**
//    * Initialize payment with Paystack
//    * @param {String} voteId - Vote ID
//    * @param {String} email - Customer email
//    * @param {String} phoneNumber - Customer phone (optional)
//    * @returns {Object} - Payment initialization data
//    */


//   static async chargePaystackMobileMoney(phoneNumber, amount, reference, paymentId) {
//   try {
//     // Format phone number (Paystack expects specific format)
//     const formattedPhone = phoneNumber.startsWith('233') 
//       ? phoneNumber 
//       : phoneNumber.startsWith('0')
//       ? `233${phoneNumber.substring(1)}`
//       : `233${phoneNumber}`;

//     console.log('💳 Charging mobile money:', {
//       phone: formattedPhone,
//       amount,
//       reference,
//     });

//     const response = await axios.post(
//       'https://api.paystack.co/charge',
//       {
//         email: `${formattedPhone}@eballotbox.voting`,
//         amount: amount * 100, // Convert to pesewas
//         mobile_money: {
//           phone: formattedPhone,
//           provider: 'mtn', // or 'vod', 'tgo' - detect from phone
//         },
//         reference,
//         metadata: {
//           paymentId,
//         },
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
//           'Content-Type': 'application/json',
//         },
//       }
//     );

//     console.log('✅ Mobile money charge response:', response.data);
//     return response.data;

//   } catch (error) {
//     console.error('❌ Mobile money charge error:', error.response?.data || error.message);
//     throw error;
//   }
// }


// //   static async initializePaystackPayment(voteId, phoneNumber = null) {
// //   // Get vote details
// //   const vote = await prisma.vote.findUnique({
// //     where: { id: voteId },
// //     include: {
// //       contest: true,
// //       contestant: {
// //         select: {
// //           name: true,
// //         },
// //       },
// //     },
// //   });

// //   if (!vote) {
// //     throw new Error('Vote not found');
// //   }

// //   if (vote.status === 'COMPLETED') {
// //     throw new Error('Vote already paid');
// //   }

// //   // Generate email from phone number or use default
// //   const email = phoneNumber 
// //     ? `${phoneNumber.replace(/[^0-9]/g, '')}@eballotbox.voting` 
// //     : 'noreply@eballotbox.voting';

// //   // Calculate amount (in kobo for Paystack - multiply by 100)
// //   const amount = vote.contest.votePrice * vote.voteCount * 100;

// //   // Generate unique reference
// //   const reference = `NFA-${Date.now()}-${voteId.substring(0, 8)}`;

// //   // Create payment record
// //   const payment = await prisma.payment.create({
// //     data: {
// //       voteId,
// //       contestId: vote.contestId,
// //       userId: vote.userId,
// //       amount: vote.contest.votePrice * vote.voteCount,
// //       method: PAYMENT_METHODS.PAYSTACK,
// //       status: PAYMENT_STATUS.PENDING,
// //       reference,
// //       phoneNumber,
// //       metadata: {
// //         contestantName: vote.contestant.name,
// //         voteCount: vote.voteCount,
// //       },
// //     },
// //   });

// //   try {
// //     // Initialize payment with Paystack
// //     const response = await axios.post(
// //       'https://api.paystack.co/transaction/initialize',
// //       {
// //         email,
// //         amount,
// //         reference,
// //         callback_url: config.paystack.callbackUrl,
// //         metadata: {
// //           voteId,
// //           paymentId: payment.id,
// //           contestId: vote.contestId,
// //           contestantName: vote.contestant.name,
// //         },
// //       },
// //       {
// //         headers: {
// //           Authorization: `Bearer ${config.paystack.secretKey}`,
// //           'Content-Type': 'application/json',
// //         },
// //       }
// //     );

// //     // Send SMS notification about payment initialization
// //     try {
// //       if (phoneNumber) {
// //         const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
// //         if (formattedPhone) {
// //           const message = `Payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${payment.amount}\nReference: ${reference}\n\nComplete payment to confirm your votes.\n\neBallot Box`;
// //           await smsService.sendSMS(formattedPhone, message);
// //           console.log(`Payment initiation SMS sent to ${formattedPhone}`);
// //         }
// //       }
// //     } catch (smsError) {
// //       console.error('Failed to send payment initiation SMS:', smsError.message);
// //     }

// //     return {
// //       paymentId: payment.id,
// //       reference,
// //       authorizationUrl: response.data.data.authorization_url,
// //       accessCode: response.data.data.access_code,
// //     };
// //   } catch (error) {
// //     // Update payment status to failed
// //     await prisma.payment.update({
// //       where: { id: payment.id },
// //       data: { status: PAYMENT_STATUS.FAILED },
// //     });

// //     throw new Error(
// //       error.response?.data?.message || 'Failed to initialize payment'
// //     );
// //   }
// // }

// /**
//  * Initialize Paystack payment (works for both web and USSD)
//  * UPDATED: Better support for USSD-initiated payments
//  */
// static async initializePaystackPayment(voteId, phoneNumber = null) {
//   // Get vote details
//   const vote = await prisma.vote.findUnique({
//     where: { id: voteId },
//     include: {
//       contest: true,
//       contestant: {
//         select: {
//           name: true,
//         },
//       },
//     },
//   });

//   if (!vote) {
//     throw new Error('Vote not found');
//   }

//   if (vote.status === 'COMPLETED') {
//     throw new Error('Vote already paid');
//   }

//   // Generate email from phone number or use default
//   const email = phoneNumber 
//     ? `${phoneNumber.replace(/[^0-9]/g, '')}@eballotbox.voting` 
//     : 'noreply@eballotbox.voting';

//   // Calculate amount (in pesewas/kobo for Paystack - multiply by 100)
//   const amount = vote.contest.votePrice * vote.voteCount * 100;

//   // Generate unique reference
//   const reference = `EB-${Date.now()}-${voteId.substring(0, 8)}`;

//   // Create payment record
//   const payment = await prisma.payment.create({
//     data: {
//       voteId,
//       contestId: vote.contestId,
//       userId: vote.userId,
//       amount: vote.contest.votePrice * vote.voteCount,
//       method: 'PAYSTACK',
//       status: 'PENDING',
//       reference,
//       phoneNumber,
//       metadata: {
//         contestantName: vote.contestant.name,
//         voteCount: vote.voteCount,
//         initiatedVia: phoneNumber ? 'USSD' : 'WEB',
//       },
//     },
//   });

//   try {
//     // Initialize payment with Paystack
//     const response = await axios.post(
//       'https://api.paystack.co/transaction/initialize',
//       {
//         email,
//         amount,
//         reference,
//         // ✨ IMPORTANT: Add mobile money channel
//         channels: ['mobile_money', 'card'], // Enable MoMo and card
//         callback_url: `${process.env.BACKEND_URL}/api/payments/paystack/callback`,
//         metadata: {
//           voteId,
//           paymentId: payment.id,
//           contestId: vote.contestId,
//           contestantName: vote.contestant.name,
//           phoneNumber: phoneNumber,
//           initiatedVia: phoneNumber ? 'USSD' : 'WEB',
//         },
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
//           'Content-Type': 'application/json',
//         },
//       }
//     );

//     // ✨ If USSD, automatically trigger mobile money payment
//     if (phoneNumber) {
//       console.log('📱 USSD payment - triggering mobile money charge...');
      
//       try {
//         // Charge mobile money directly
//         await this.chargePaystackMobileMoney(
//           phoneNumber,
//           amount / 100, // Convert back to GHS
//           reference,
//           payment.id
//         );
//       } catch (momoError) {
//         console.error('❌ Mobile money charge failed:', momoError.message);
//         // Don't throw - user can still complete via web
//       }
//     }

//     // Send SMS notification
//     try {
//       if (phoneNumber) {
//         const smsService = require('./sms.service');
//         const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
//         if (formattedPhone) {
//           const message = 
//             `Payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\n` +
//             `Amount: GHS ${payment.amount}\n` +
//             `Reference: ${reference}\n\n` +
//             `Approve the payment prompt on your phone to complete.\n\n` +
//             `eBallot Box`;
//           await smsService.sendSMS(formattedPhone, message);
//         }
//       }
//     } catch (smsError) {
//       console.error('Failed to send payment SMS:', smsError.message);
//     }

//     return {
//       paymentId: payment.id,
//       reference,
//       authorizationUrl: response.data.data.authorization_url,
//       accessCode: response.data.data.access_code,
//     };

//   } catch (error) {
//     // Update payment status to failed
//     await prisma.payment.update({
//       where: { id: payment.id },
//       data: { status: 'FAILED' },
//     });

//     throw new Error(
//       error.response?.data?.message || 'Failed to initialize payment'
//     );
//   }
// }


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

//       throw new Error(
//         error.response?.data?.message ||
//           error.message ||
//           'Payment verification failed'
//       );
//     }
//   }

//   /**
//    * Initialize payment with Appsnmobile
//    * @param {String} voteId - Vote ID
//    * @param {String} phoneNumber - Customer phone number
//    * @returns {Object} - Payment initialization data
//    */
//   static async initializeAppsnmobilePayment(voteId, phoneNumber) {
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
//     const reference = `NFA-APM-${Date.now()}-${voteId.substring(0, 8)}`;

//     // Create payment record
//     const payment = await prisma.payment.create({
//       data: {
//         voteId,
//         contestId: vote.contestId,
//         userId: vote.userId,
//         amount,
//         method: PAYMENT_METHODS.APPSNMOBILE,
//         status: PAYMENT_STATUS.PENDING,
//         reference,
//         phoneNumber,
//         metadata: {
//           contestantName: vote.contestant.name,
//           voteCount: vote.voteCount,
//         },
//       },
//     });

//     // Send SMS notification
//     try {
//       const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
//       if (formattedPhone) {
//         const message = `Mobile Money payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${amount}\nReference: ${reference}\n\nPlease complete payment on your phone.\n\neBallot Box`;
//         await smsService.sendSMS(formattedPhone, message);
//         console.log(`Appsnmobile payment SMS sent to ${formattedPhone}`);
//       }
//     } catch (smsError) {
//       console.error('Failed to send Appsnmobile payment SMS:', smsError.message);
//     }

//     // TODO: Integrate with Appsnmobile API
//     // This is a placeholder - you'll need to add actual Appsnmobile integration
    
//     return {
//       paymentId: payment.id,
//       reference,
//       message: 'Payment initiated. Please complete payment on your phone.',
//     };
//   }

//   /**
//    * Get payment by ID
//    * @param {String} paymentId - Payment ID
//    * @returns {Object} - Payment details
//    */
//   static async getPaymentById(paymentId) {
//     const payment = await prisma.payment.findUnique({
//       where: { id: paymentId },
//       include: {
//         vote: {
//           include: {
//             contestant: {
//               select: {
//                 id: true,
//                 name: true,
//                 photo: true,
//               },
//             },
//             category: {
//               select: {
//                 id: true,
//                 name: true,
//               },
//             },
//             contest: {
//               select: {
//                 id: true,
//                 title: true,
//               },
//             },
//           },
//         },
//         user: {
//           select: {
//             id: true,
//             email: true,
//             firstName: true,
//             lastName: true,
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
//    * Get payments for a contest
//    * @param {String} contestId - Contest ID
//    * @param {String} userId - User ID (for ownership check)
//    * @param {String} userRole - User role
//    * @param {Object} filters - Filter options
//    * @returns {Object} - Payments list with pagination
//    */
//   static async getContestPayments(contestId, userId, userRole, filters = {}) {
//     const { page = 1, pageSize = 20, status, method } = filters;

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

//     const skip = (page - 1) * pageSize;
//     const take = parseInt(pageSize);

//     const where = { contestId };

//     if (status) {
//       where.status = status;
//     }

//     if (method) {
//       where.method = method;
//     }

//     const [payments, total] = await Promise.all([
//       prisma.payment.findMany({
//         where,
//         include: {
//           vote: {
//             select: {
//               id: true,
//               voteCount: true,
//               voterName: true,
//               voterEmail: true,
//               contestant: {
//                 select: {
//                   id: true,
//                   name: true,
//                 },
//               },
//             },
//           },
//         },
//         skip,
//         take,
//         orderBy: { createdAt: 'desc' },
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

  
// // ============================================
// // ADD THESE METHODS TO YOUR payment.service.js
// // Add at the end, before module.exports
// // ============================================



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
//         `Voting for: ${vote.contestant.name}\n` +
//         `Votes: ${vote.voteCount}\n` +
//         `Amount: GHS ${amount}\n\n` +
//         `Dial ${ArkeselService.getShortcode()} to complete payment\n\n` +
//         `Reference: ${reference}`;

//       // Send SMS with USSD instructions
//       await ArkeselService.sendSMS(formattedPhone, ussdMenu);

//       return {
//         paymentId: payment.id,
//         reference,
//         ussdShortcode: ArkeselService.getShortcode(),
//         amount,
//         phoneNumber: formattedPhone,
//         network,
//         instructions: `Dial ${ArkeselService.getShortcode()} on your phone to complete payment`,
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
//    * Handle USSD callback from Arkesel
//    * @param {Object} callbackData - Callback data from Arkesel
//    * @returns {Object} - USSD menu response
//    */
//   // static async handleArkeselUSSDCallback(callbackData) {
//   //   const ussdData = ArkeselService.processUSSDCallback(callbackData);

//   //   const { sessionId, phoneNumber, userInput, type } = ussdData;

//   //   // Initialize session if not exists
//   //   if (type === 'initiate') {
//   //     return {
//   //       menu: 'Welcome to eBallot Box USSD Voting\n\n' +
//   //         '1. Vote for Contestant\n' +
//   //         '2. Check Vote Status\n' +
//   //         '3. Help',
//   //       action: 'continue',
//   //     };
//   //   }

//   //   // Process user input based on menu level
//   //   const inputParts = userInput.split('*');
//   //   const currentInput = inputParts[inputParts.length - 1];

//   //   // Main menu
//   //   if (inputParts.length === 1) {
//   //     if (currentInput === '1') {
//   //       // Get active contests
//   //       const contests = await prisma.contest.findMany({
//   //         where: {
//   //           status: 'ACTIVE',
//   //           isPaused: false,
//   //         },
//   //         select: {
//   //           id: true,
//   //           title: true,
//   //         },
//   //         take: 5,
//   //       });

//   //       if (contests.length === 0) {
//   //         return {
//   //           menu: 'No active contests available at the moment.',
//   //           action: 'end',
//   //         };
//   //       }

//   //       let menu = 'Select Contest:\n';
//   //       contests.forEach((contest, index) => {
//   //         menu += `${index + 1}. ${contest.title}\n`;
//   //       });

//   //       return {
//   //         menu,
//   //         action: 'continue',
//   //         data: { contests },
//   //       };
//   //     } else if (currentInput === '2') {
//   //       return {
//   //         menu: 'Enter your payment reference to check status:',
//   //         action: 'continue',
//   //       };
//   //     } else if (currentInput === '3') {
//   //       return {
//   //         menu: 'eBallot Box USSD Voting\n\n' +
//   //           'Vote for your favorite contestants via USSD.\n\n' +
//   //           'For support: Call 0XX XXX XXXX',
//   //         action: 'end',
//   //       };
//   //     } else {
//   //       return {
//   //         menu: 'Invalid option. Please try again.',
//   //         action: 'end',
//   //       };
//   //     }
//   //   }

//   //   // Default end response
//   //   return {
//   //     menu: 'Thank you for using eBallot Box!',
//   //     action: 'end',
//   //   };
//   // }

//   /**
//  * Handle USSD callback from Arkesel
//  * @param {Object} callbackData - Callback data from Arkesel
//  * @returns {Object} - USSD menu response
//  */
// // static async handleArkeselUSSDCallback(callbackData) {
// //   // Validate that we have the required data
// //   if (!callbackData || !callbackData.userData) {
// //     return {
// //       menu: 'Invalid request. Please try again.',
// //       action: 'end',
// //     };
// //   }

// //   const ussdData = ArkeselService.processUSSDCallback(callbackData);

// //   const { sessionId, phoneNumber, userInput, type } = ussdData;

// //   // Initialize session if not exists
// //   if (type === 'initiate') {
// //     return {
// //       menu: 'Welcome to eBallot Box USSD Voting\n\n' +
// //         '1. Vote for Contestant\n' +
// //         '2. Check Vote Status\n' +
// //         '3. Help',
// //       action: 'continue',
// //     };
// //   }

// //   // Validate userInput before splitting
// //   if (!userInput || typeof userInput !== 'string') {
// //     return {
// //       menu: 'Invalid input. Please try again.',
// //       action: 'end',
// //     };
// //   }

// //   // Process user input based on menu level
// //   const inputParts = userInput.split('*');
// //   const currentInput = inputParts[inputParts.length - 1];

// //   // Main menu
// //   if (inputParts.length === 1) {
// //     if (currentInput === '1') {
// //       // Get active contests
// //       const contests = await prisma.contest.findMany({
// //         where: {
// //           status: 'ACTIVE',
// //           isPaused: false,
// //         },
// //         select: {
// //           id: true,
// //           title: true,
// //         },
// //         take: 5,
// //       });

// //       if (contests.length === 0) {
// //         return {
// //           menu: 'No active contests available at the moment.',
// //           action: 'end',
// //         };
// //       }

// //       let menu = 'Select Contest:\n';
// //       contests.forEach((contest, index) => {
// //         menu += `${index + 1}. ${contest.title}\n`;
// //       });

// //       return {
// //         menu,
// //         action: 'continue',
// //         data: { contests },
// //       };
// //     } else if (currentInput === '2') {
// //       return {
// //         menu: 'Enter your payment reference to check status:',
// //         action: 'continue',
// //       };
// //     } else if (currentInput === '3') {
// //       return {
// //         menu: 'eBallot Box USSD Voting\n\n' +
// //           'Vote for your favorite contestants via USSD.\n\n' +
// //           'For support: Call 0XX XXX XXXX',
// //         action: 'end',
// //       };
// //     } else {
// //       return {
// //         menu: 'Invalid option. Please try again.',
// //         action: 'end',
// //       };
// //     }
// //   }

// //   // Default end response
// //   return {
// //     menu: 'Thank you for using eBallot Box!',
// //     action: 'end',
// //   };
// // }

// // static async handleArkeselUSSDCallback(req, res, next) {
// //   try {
// //     console.log('📱 Arkesel USSD Request:', req.body);
    
// //     const response = await ArkeselService.processUSSDRequest(req.body); // ✅ AWAIT
    
// //     console.log('✅ USSD Response:', response);
// //     return res.json(response);
// //   } catch (error) {
// //     console.error('❌ USSD callback error:', error);
// //     next(error);
// //   }
// // }

  

//   /**
//    * Verify USSD payment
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

//     // For USSD, manual verification or webhook from Arkesel would update status
//     // Return current status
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
          initiatedVia: phoneNumber ? 'USSD' : 'WEB', // ✨ Track payment source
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
          channels: ['mobile_money', 'card'], // ✨ Enable both MoMo and Card
          callback_url: config.paystack.callbackUrl, // ✅ Use existing config
          metadata: {
            voteId,
            paymentId: payment.id,
            contestId: vote.contestId,
            contestantName: vote.contestant.name,
            phoneNumber: phoneNumber, // ✨ Include phone for tracking
            initiatedVia: phoneNumber ? 'USSD' : 'WEB', // ✨ Track source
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
   * Verify Paystack payment
   * @param {String} reference - Payment reference
   * @returns {Object} - Payment verification result
   */
  static async verifyPaystackPayment(reference) {
    try {
      console.log('=== PAYMENT VERIFICATION START ===');
      console.log('Reference received:', reference);

      // Validate reference
      if (!reference || typeof reference !== 'string') {
        console.error('Invalid reference format');
        throw new Error('Invalid reference format');
      }

      // Find payment in database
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

      // Check if already completed (idempotency)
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

      // Call Paystack API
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

      // Verify payment status
      if (status !== 'success') {
        console.error('Paystack payment status is not success:', status);
        throw new Error(`Payment status is ${status}, expected success`);
      }

      // Verify amount matches
      const expectedMinor = Math.round((payment.amount || 0) * 100);
      if (Number(amountMinor) !== expectedMinor) {
        console.error('Amount mismatch!');
        throw new Error(
          `Amount mismatch: expected ${expectedMinor}, got ${amountMinor}`
        );
      }

      // Check vote exists
      if (!payment.vote) {
        console.error('Vote not found for payment');
        throw new Error('Associated vote not found');
      }

      // Update payment and vote in transaction
      console.log('Starting transaction to update records...');
      const result = await prisma.$transaction(async (tx) => {
        // Update payment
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

        // Update vote
        const updatedVote = await tx.vote.update({
          where: { id: payment.voteId },
          data: { status: 'COMPLETED' },
        });

        // Update contestant vote count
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

      // Send payment success SMS notification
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
        // Don't throw error - SMS failure shouldn't block verification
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
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {String} userRole - User role
   * @param {Object} filters - Filter options (status, method, page, pageSize)
   * @returns {Object} - Payments and pagination info
   */
  static async getContestPayments(contestId, userId, userRole, filters = {}) {
    // Super Admin can view all contests, others need ownership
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
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {String} userRole - User role
   * @returns {Object} - Payment statistics
   */
  static async getPaymentStats(contestId, userId, userRole) {
    // Super Admin can view all contests, others need ownership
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
   * @param {String} reference - Payment reference
   * @param {String} reason - Failure reason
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

      // Update payment status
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

      // Send failure notification SMS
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
   * ============================================
   * ARKESEL USSD PAYMENT METHODS
   * ============================================
   */

  /**
   * Initialize USSD payment via Arkesel
   * @param {String} voteId - Vote ID
   * @param {String} phoneNumber - Customer phone
   * @returns {Object} - USSD payment initialization data
   */
  static async initializeArkeselPayment(voteId, phoneNumber) {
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

    // Calculate amount
    const amount = vote.contest.votePrice * vote.voteCount;

    // Generate unique reference
    const reference = `USSD-${Date.now()}-${voteId.substring(0, 8)}`;

    // Detect network
    const network = ArkeselService.detectNetwork(phoneNumber);

    // Create payment record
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
      // Format phone number
      const formattedPhone = ArkeselService.formatPhoneNumber(phoneNumber);

      // Generate USSD menu
      const ussdMenu = `Welcome to eBallot Box\n\n` +
        `Vote for: ${vote.contestant.name}\n` +
        `Contest: ${vote.contest.title}\n` +
        `Votes: ${vote.voteCount}\n` +
        `Amount: GHS ${amount}\n\n` +
        `Dial ${ArkeselService.getShortcode()} to complete payment.\n\n` +
        `Reference: ${reference}`;

      // Send SMS with USSD instructions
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
      // Update payment status to failed
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PAYMENT_STATUS.FAILED },
      });

      throw new Error(
        error.message || 'Failed to initialize USSD payment'
      );
    }
  }

  /**
   * Verify USSD payment
   * ✅ UPDATED: Now supports Paystack payments initiated via USSD
   * @param {String} reference - Payment reference
   * @returns {Object} - Payment verification result
   */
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

    // Check if already completed
    if (payment.status === 'COMPLETED') {
      return {
        success: true,
        message: 'Payment already verified',
        payment,
      };
    }

    // ✨ NEW: If payment is via Paystack (USSD-initiated), use Paystack verification
    if (payment.method === PAYMENT_METHODS.PAYSTACK) {
      return await this.verifyPaystackPayment(reference);
    }

    // For pure USSD payments, return current status
    return {
      success: payment.status === 'COMPLETED',
      message: payment.status === 'PENDING' 
        ? 'Payment is pending. Please complete USSD payment.' 
        : 'Payment verification result',
      payment,
    };
  }

  /**
   * Complete USSD payment (called by webhook or manual confirmation)
   * @param {String} reference - Payment reference
   * @param {Object} transactionData - Transaction details
   * @returns {Object} - Completion result
   */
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

    // Update payment and vote in transaction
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

    // Send success SMS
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

  /**
   * Get USSD shortcode
   * @returns {String} - USSD shortcode
   */
  static getUSSDShortcode() {
    return ArkeselService.getShortcode();
  }
}

module.exports = PaymentService;