// const prisma = require('../config/database');
// const axios = require('axios');
// const config = require('../config/env');
// const { PAYMENT_STATUS, PAYMENT_METHODS, USER_ROLES } = require('../config/constants');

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
//   static async initializePaystackPayment(voteId, email, phoneNumber = null) {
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
//           // callback_url: config.paystack.callbackUrl,
//           callback_url: config.paystack.callbackUrl,
//           metadata: {
//             voteId,
//             paymentId: payment.id,
//             contestId: vote.contestId,
//             contestantName: vote.contestant.name,
//           },
//         },
//         {
//           headers: {
//             Authorization: `Bearer ${config.paystack.secretKey}`,
//             'Content-Type': 'application/json',
//           },
//         }
//       );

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
//    * Verify Paystack payment
//    * @param {String} reference - Payment reference
//    * @returns {Object} - Payment verification result
//    */
//   // static async verifyPaystackPayment(reference) {
//   //   try {
//   //     // Verify payment with Paystack
//   //     const response = await axios.get(
//   //       `https://api.paystack.co/transaction/verify/${reference}`,
//   //       {
//   //         headers: {
//   //           Authorization: `Bearer ${config.paystack.secretKey}`,
//   //         },
//   //       }
//   //     );

//   //     const { status, amount, metadata } = response.data.data;

//   //     if (status === 'success') {
//   //       // Get payment record
//   //       const payment = await prisma.payment.findUnique({
//   //         where: { reference },
//   //         include: {
//   //           vote: {
//   //             include: {
//   //               contestant: true,
//   //             },
//   //           },
//   //         },
//   //       });

//   //       if (!payment) {
//   //         throw new Error('Payment record not found');
//   //       }

//   //       // Update payment and vote in a transaction
//   //       const result = await prisma.$transaction(async (tx) => {
//   //         // Update payment status
//   //         const updatedPayment = await tx.payment.update({
//   //           where: { id: payment.id },
//   //           data: {
//   //             status: PAYMENT_STATUS.COMPLETED,
//   //             metadata: {
//   //               ...payment.metadata,
//   //               paystackResponse: response.data.data,
//   //             },
//   //           },
//   //         });

//   //         // Update vote status
//   //         await tx.vote.update({
//   //           where: { id: payment.voteId },
//   //           data: { status: 'COMPLETED' },
//   //         });

//   //         // Update contestant vote count
//   //         await tx.contestant.update({
//   //           where: { id: payment.vote.contestantId },
//   //           data: {
//   //             voteCount: {
//   //               increment: payment.vote.voteCount,
//   //             },
//   //           },
//   //         });

//   //         return updatedPayment;
//   //       });

//   //       return {
//   //         success: true,
//   //         message: 'Payment verified successfully',
//   //         payment: result,
//   //       };
//   //     } else {
//   //       throw new Error('Payment verification failed');
//   //     }
//   //   } catch (error) {
//   //     throw new Error(
//   //       error.response?.data?.message || error.message || 'Payment verification failed'
//   //     );
//   //   }
//   // }

//   // services/payment.service.js (inside verifyPaystackPayment)

// // static async verifyPaystackPayment(reference) {
// //   try {
// //     const response = await axios.get(
// //       `https://api.paystack.co/transaction/verify/${reference}`,
// //       { headers: { Authorization: `Bearer ${config.paystack.secretKey}` } }
// //     );

// //     const data = response.data?.data;
// //     if (!data) throw new Error('Invalid Paystack response');

// //     const { status, amount: amountMinor } = data;

// //     // Find payment
// //     const payment = await prisma.payment.findUnique({
// //       where: { reference },
// //       include: {
// //         vote: { include: { contestant: true, contest: true } },
// //       },
// //     });
// //     if (!payment) throw new Error('Payment record not found');

// //     // Idempotency
// //     if (payment.status === PAYMENT_STATUS.COMPLETED) {
// //       return { success: true, message: 'Payment already verified', payment };
// //     }

// //     // Amount check (stored amount is major units)
// //     const expectedMinor = Math.round((payment.amount || 0) * 100);
// //     if (Number(amountMinor) !== expectedMinor) {
// //       throw new Error('Amount mismatch during verification');
// //     }

// //     if (status !== 'success') throw new Error('Payment verification failed');

// //     const result = await prisma.$transaction(async (tx) => {
// //       const updatedPayment = await tx.payment.update({
// //         where: { id: payment.id },
// //         data: {
// //           status: PAYMENT_STATUS.COMPLETED,
// //           metadata: { ...payment.metadata, paystackResponse: data },
// //         },
// //       });

// //       await tx.vote.update({
// //         where: { id: payment.voteId },
// //         data: { status: 'COMPLETED' },
// //       });

// //       await tx.contestant.update({
// //         where: { id: payment.vote.contestantId },
// //         data: { voteCount: { increment: payment.vote.voteCount } },
// //       });

// //       return updatedPayment;
// //     });

// //     return { success: true, message: 'Payment verified successfully', payment: result };
// //   } catch (error) {
// //     throw new Error(
// //       error.response?.data?.message || error.message || 'Payment verification failed'
// //     );
// //   }
// // }


// static async verifyPaystackPayment(reference) {
//   try {
//     console.log('=== PAYMENT VERIFICATION START ===');
//     console.log('Reference received:', reference);
//     console.log('Reference type:', typeof reference);
//     console.log('Reference length:', reference.length);

//     // 1. Validate reference
//     if (!reference || typeof reference !== 'string') {
//       console.error('Invalid reference format');
//       throw new Error('Invalid reference format');
//     }

//     // 2. Find payment in database
//     console.log('Looking up payment in database...');
//     const payment = await prisma.payment.findUnique({
//       where: { reference },
//       include: {
//         vote: { 
//           include: { 
//             contestant: true, 
//             contest: true 
//           } 
//         },
//       },
//     });

//     if (!payment) {
//       console.error('Payment not found for reference:', reference);
//       console.error('Searched in payments table with reference =', reference);
//       throw new Error(`Payment not found for reference: ${reference}`);
//     }

//     console.log('Payment found:', {
//       id: payment.id,
//       status: payment.status,
//       amount: payment.amount,
//       voteId: payment.voteId,
//     });

//     // 3. Check if already completed (idempotency)
//     if (payment.status === 'COMPLETED') {
//       console.log('Payment already verified (idempotent)');
//       return {
//         success: true,
//         message: 'Payment already verified',
//         payment: {
//           id: payment.id,
//           reference: payment.reference,
//           status: payment.status,
//           amount: payment.amount,
//         },
//       };
//     }

//     // 4. Call Paystack API
//     console.log('Calling Paystack API...');
//     console.log('Paystack URL:', `https://api.paystack.co/transaction/verify/${reference}`);
//     console.log('Using secret key:', config.paystack.secretKey ? 'SET' : 'NOT SET');

//     if (!config.paystack.secretKey) {
//       throw new Error('PAYSTACK_SECRET_KEY not configured in environment');
//     }

//     const response = await axios.get(
//       `https://api.paystack.co/transaction/verify/${reference}`,
//       {
//         headers: {
//           Authorization: `Bearer ${config.paystack.secretKey}`,
//         },
//       }
//     );

//     console.log('Paystack response received');
//     const data = response.data?.data;

//     if (!data) {
//       console.error('Invalid Paystack response structure');
//       throw new Error('Invalid Paystack response');
//     }

//     console.log('Paystack data:', {
//       status: data.status,
//       amount: data.amount,
//       reference: data.reference,
//     });

//     const { status, amount: amountMinor } = data;

//     // 5. Verify payment status
//     if (status !== 'success') {
//       console.error('Paystack payment status is not success:', status);
//       throw new Error(`Payment status is ${status}, expected success`);
//     }

//     // 6. Verify amount matches
//     console.log('Verifying amount...');
//     const expectedMinor = Math.round((payment.amount || 0) * 100);
//     console.log('Expected amount (minor):', expectedMinor);
//     console.log('Paystack amount (minor):', amountMinor);

//     if (Number(amountMinor) !== expectedMinor) {
//       console.error('Amount mismatch!');
//       throw new Error(
//         `Amount mismatch: expected ${expectedMinor}, got ${amountMinor}`
//       );
//     }

//     // 7. Check vote exists
//     if (!payment.vote) {
//       console.error('Vote not found for payment');
//       throw new Error('Associated vote not found');
//     }

//     console.log('Vote found:', {
//       id: payment.vote.id,
//       status: payment.vote.status,
//       voteCount: payment.vote.voteCount,
//     });

//     // 8. Update payment and vote in transaction
//     console.log('Starting transaction to update records...');
//     const result = await prisma.$transaction(async (tx) => {
//       // Update payment
//       console.log('Updating payment status to COMPLETED...');
//       const updatedPayment = await tx.payment.update({
//         where: { id: payment.id },
//         data: {
//           status: 'COMPLETED',
//           metadata: {
//             ...payment.metadata,
//             paystackResponse: data,
//           },
//         },
//       });
//       console.log('Payment updated');

//       // Update vote
//       console.log('Updating vote status to COMPLETED...');
//       const updatedVote = await tx.vote.update({
//         where: { id: payment.voteId },
//         data: { status: 'COMPLETED' },
//       });
//       console.log('Vote updated');

//       // Update contestant vote count
//       console.log(
//         `Incrementing contestant ${payment.vote.contestantId} vote count by ${payment.vote.voteCount}...`
//       );
//       const updatedContestant = await tx.contestant.update({
//         where: { id: payment.vote.contestantId },
//         data: {
//           voteCount: {
//             increment: payment.vote.voteCount,
//           },
//         },
//       });
//       console.log('Contestant updated. New vote count:', updatedContestant.voteCount);

//       return {
//         payment: updatedPayment,
//         vote: updatedVote,
//         contestant: updatedContestant,
//       };
//     });

//     console.log('=== PAYMENT VERIFICATION SUCCESS ===');

//     return {
//       success: true,
//       message: 'Payment verified successfully',
//       payment: {
//         id: result.payment.id,
//         reference: result.payment.reference,
//         status: result.payment.status,
//         amount: result.payment.amount,
//       },
//       vote: {
//         id: result.vote.id,
//         status: result.vote.status,
//         voteCount: result.vote.voteCount,
//       },
//     };
//   } catch (error) {
//     console.error('=== PAYMENT VERIFICATION ERROR ===');
//     console.error('Error message:', error.message);
//     console.error('Error stack:', error.stack);

//     if (error.response) {
//       console.error('Paystack API error:', {
//         status: error.response.status,
//         data: error.response.data,
//       });
//     }

//     throw new Error(
//       error.response?.data?.message ||
//         error.message ||
//         'Payment verification failed'
//     );
//   }
// }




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
//    * @param {Object} filters - Filter options
//    * @returns {Object} - Payments list with pagination
//    */
//   // static async getContestPayments(contestId, userId, filters = {}) {
//   //   const { page = 1, pageSize = 20, status, method } = filters;

//   //   // Verify contest belongs to user
//   //   const contest = await prisma.contest.findFirst({
//   //     where: {
//   //       id: contestId,
//   //       userId,
//   //     },
//   //   });

//   //   if (!contest) {
//   //     throw new Error('Contest not found or you do not have access');
//   //   }

//   //   const skip = (page - 1) * pageSize;
//   //   const take = parseInt(pageSize);

//   //   // Build where clause
//   //   const where = { contestId };

//   //   if (status) {
//   //     where.status = status;
//   //   }

//   //   if (method) {
//   //     where.method = method;
//   //   }

//   //   // Get payments and total
//   //   const [payments, total] = await Promise.all([
//   //     prisma.payment.findMany({
//   //       where,
//   //       include: {
//   //         vote: {
//   //           select: {
//   //             id: true,
//   //             voteCount: true,
//   //             voterName: true,
//   //             voterEmail: true,
//   //             contestant: {
//   //               select: {
//   //                 id: true,
//   //                 name: true,
//   //               },
//   //             },
//   //           },
//   //         },
//   //       },
//   //       skip,
//   //       take,
//   //       orderBy: { createdAt: 'desc' },
//   //     }),
//   //     prisma.payment.count({ where }),
//   //   ]);

//   //   return {
//   //     payments,
//   //     pagination: {
//   //       page: parseInt(page),
//   //       pageSize: take,
//   //       total,
//   //       totalPages: Math.ceil(total / take),
//   //     },
//   //   };
//   // }
//    static async getContestPayments(contestId, userId, userRole, filters = {}) {
//     const { page = 1, pageSize = 20, status, method } = filters;

//     // ✅ Super Admin can view all contests, others need ownership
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
//    * @returns {Object} - Payment statistics
//    */
//   // static async getPaymentStats(contestId, userId) {
//   //   const contest = await prisma.contest.findFirst({
//   //     where: {
//   //       id: contestId,
//   //       userId,
//   //     },
//   //   });

//   //   if (!contest) {
//   //     throw new Error('Contest not found or you do not have access');
//   //   }

//   //   // Get payment statistics
//   //   const stats = await prisma.payment.aggregate({
//   //     where: {
//   //       contestId,
//   //       status: PAYMENT_STATUS.COMPLETED,
//   //     },
//   //     _sum: { amount: true },
//   //     _count: true,
//   //   });

//   //   // Get payments by method
//   //   const paymentsByMethod = await prisma.payment.groupBy({
//   //     by: ['method'],
//   //     where: {
//   //       contestId,
//   //       status: PAYMENT_STATUS.COMPLETED,
//   //     },
//   //     _sum: { amount: true },
//   //     _count: true,
//   //   });

//   //   return {
//   //     totalRevenue: stats._sum.amount || 0,
//   //     totalPayments: stats._count,
//   //     paymentsByMethod,
//   //   };
//   // }
//    static async getPaymentStats(contestId, userId, userRole) {
//     // ✅ Super Admin can view all contests, others need ownership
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
// }

// module.exports = PaymentService;




const prisma = require('../config/database');
const axios = require('axios');
const config = require('../config/env');
const { PAYMENT_STATUS, PAYMENT_METHODS, USER_ROLES } = require('../config/constants');
const smsService = require('./sms.service');

/**
 * Payment Service
 */
class PaymentService {
  /**
   * Initialize payment with Paystack
   * @param {String} voteId - Vote ID
   * @param {String} email - Customer email
   * @param {String} phoneNumber - Customer phone (optional)
   * @returns {Object} - Payment initialization data
   */
  // static async initializePaystackPayment(voteId, email, phoneNumber = null) {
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

  //   // Calculate amount (in kobo for Paystack - multiply by 100)
  //   const amount = vote.contest.votePrice * vote.voteCount * 100;

  //   // Generate unique reference
  //   const reference = `NFA-${Date.now()}-${voteId.substring(0, 8)}`;

  //   // Create payment record
  //   const payment = await prisma.payment.create({
  //     data: {
  //       voteId,
  //       contestId: vote.contestId,
  //       userId: vote.userId,
  //       amount: vote.contest.votePrice * vote.voteCount,
  //       method: PAYMENT_METHODS.PAYSTACK,
  //       status: PAYMENT_STATUS.PENDING,
  //       reference,
  //       phoneNumber,
  //       metadata: {
  //         contestantName: vote.contestant.name,
  //         voteCount: vote.voteCount,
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
  //         callback_url: config.paystack.callbackUrl,
  //         metadata: {
  //           voteId,
  //           paymentId: payment.id,
  //           contestId: vote.contestId,
  //           contestantName: vote.contestant.name,
  //         },
  //       },
  //       {
  //         headers: {
  //           Authorization: `Bearer ${config.paystack.secretKey}`,
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );

  //     // Send SMS notification about payment initialization
  //     try {
  //       if (phoneNumber) {
  //         const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
  //         if (formattedPhone) {
  //           const message = `Payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${payment.amount}\nReference: ${reference}\n\nComplete payment to confirm your votes.\n\neBallot Box`;
  //           await smsService.sendSMS(formattedPhone, message);
  //           console.log(`Payment initiation SMS sent to ${formattedPhone}`);
  //         }
  //       }
  //     } catch (smsError) {
  //       console.error('Failed to send payment initiation SMS:', smsError.message);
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
  //       data: { status: PAYMENT_STATUS.FAILED },
  //     });

  //     throw new Error(
  //       error.response?.data?.message || 'Failed to initialize payment'
  //     );
  //   }
  // }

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
        callback_url: config.paystack.callbackUrl,
        metadata: {
          voteId,
          paymentId: payment.id,
          contestId: vote.contestId,
          contestantName: vote.contestant.name,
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

      throw new Error(
        error.response?.data?.message ||
          error.message ||
          'Payment verification failed'
      );
    }
  }

  /**
   * Initialize payment with Appsnmobile
   * @param {String} voteId - Vote ID
   * @param {String} phoneNumber - Customer phone number
   * @returns {Object} - Payment initialization data
   */
  static async initializeAppsnmobilePayment(voteId, phoneNumber) {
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
    const reference = `NFA-APM-${Date.now()}-${voteId.substring(0, 8)}`;

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        voteId,
        contestId: vote.contestId,
        userId: vote.userId,
        amount,
        method: PAYMENT_METHODS.APPSNMOBILE,
        status: PAYMENT_STATUS.PENDING,
        reference,
        phoneNumber,
        metadata: {
          contestantName: vote.contestant.name,
          voteCount: vote.voteCount,
        },
      },
    });

    // Send SMS notification
    try {
      const formattedPhone = smsService.formatPhoneNumber(phoneNumber);
      if (formattedPhone) {
        const message = `Mobile Money payment initiated for ${vote.voteCount} vote(s) for ${vote.contestant.name}.\n\nAmount: GHS ${amount}\nReference: ${reference}\n\nPlease complete payment on your phone.\n\neBallot Box`;
        await smsService.sendSMS(formattedPhone, message);
        console.log(`Appsnmobile payment SMS sent to ${formattedPhone}`);
      }
    } catch (smsError) {
      console.error('Failed to send Appsnmobile payment SMS:', smsError.message);
    }

    // TODO: Integrate with Appsnmobile API
    // This is a placeholder - you'll need to add actual Appsnmobile integration
    
    return {
      paymentId: payment.id,
      reference,
      message: 'Payment initiated. Please complete payment on your phone.',
    };
  }

  /**
   * Get payment by ID
   * @param {String} paymentId - Payment ID
   * @returns {Object} - Payment details
   */
  static async getPaymentById(paymentId) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        vote: {
          include: {
            contestant: {
              select: {
                id: true,
                name: true,
                photo: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
            contest: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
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
   * Get payments for a contest
   * @param {String} contestId - Contest ID
   * @param {String} userId - User ID (for ownership check)
   * @param {String} userRole - User role
   * @param {Object} filters - Filter options
   * @returns {Object} - Payments list with pagination
   */
  static async getContestPayments(contestId, userId, userRole, filters = {}) {
    const { page = 1, pageSize = 20, status, method } = filters;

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

    const skip = (page - 1) * pageSize;
    const take = parseInt(pageSize);

    const where = { contestId };

    if (status) {
      where.status = status;
    }

    if (method) {
      where.method = method;
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          vote: {
            select: {
              id: true,
              voteCount: true,
              voterName: true,
              voterEmail: true,
              contestant: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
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
}

module.exports = PaymentService;