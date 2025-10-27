// const axios = require('axios');
// const cache = require('memory-cache');
// const prisma = require('../config/database');

// /**
//  * Arkesel USSD Service
//  * Handles USSD voting and payment integration with contestant code support
//  * API Documentation: https://developers.arkesel.com
//  */
// class ArkeselService {
//   constructor() {
//      this.sessions = new Map();
//     this.apiKey = process.env.ARKESEL_API_KEY || 'ZmZpakpWQllTbE9FdkpTbE5pQlc';
//     this.shortcode = process.env.ARKESEL_SHORTCODE || '*928*928#';
//     this.baseUrl = 'https://sms.arkesel.com/api/v2';
//     this.paymentBaseUrl = 'https://payment.arkesel.com/api/v1';

//     console.log('✅ ArkeselService initialized');
//   }

//   /**
//    * Process USSD request from Arkesel
//    * This is the main handler for incoming USSD requests
//    * @param {Object} requestData - Data from Arkesel USSD callback
//    * @returns {Object} - USSD response
//    */
//   // processUSSDRequest(requestData) {
//   //   try {
//   //     const {
//   //       sessionID,
//   //       userID,
//   //       newSession,
//   //       msisdn,
//   //       userData,
//   //       network,
//   //     } = requestData;

//   //     // Validate required fields
//   //     if (!sessionID || !msisdn || !userID) {
//   //       return this.errorResponse(userID, sessionID, msisdn);
//   //     }

//   //     // Initialize new session
//   //     if (newSession) {
//   //       return this.handleNewSession(sessionID, msisdn, userID, network);
//   //     }

//   //     // Get existing session data
//   //     const userResponseTracker = cache.get(sessionID);

//   //     if (!userResponseTracker) {
//   //       return {
//   //         userID,
//   //         sessionID,
//   //         message: 'Session expired. Please dial the code again.',
//   //         continueSession: false,
//   //         msisdn
//   //       };
//   //     }

//   //     const lastResponse = userResponseTracker[userResponseTracker.length - 1];

//   //     // Route to appropriate handler based on current level
//   //     switch (lastResponse.level) {
//   //       case 1:
//   //         return this.handleMainMenu(sessionID, userID, msisdn, userData, network, userResponseTracker);
        
//   //       case 2:
//   //         return this.handleContestSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
        
//   //       case 3:
//   //         return this.handleContestantSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
        
//   //       case 4:
//   //         return this.handleAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
        
//   //       case 10: // Code entry level
//   //         return this.handleCodeEntry(sessionID, userID, msisdn, userData, network, userResponseTracker);
        
//   //       case 11: // Code confirmation level
//   //         return this.handleCodeConfirmation(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
        
//   //       case 12: // Code amount entry level
//   //         return this.handleCodeAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse);
        
//   //       default:
//   //         return this.errorResponse(userID, sessionID, msisdn);
//   //     }
//   //   } catch (error) {
//   //     console.error('USSD processing error:', error);
//   //     return this.errorResponse(
//   //       requestData.userID,
//   //       requestData.sessionID,
//   //       requestData.msisdn
//   //     );
//   //   }
//   // }

//   /**
//    * Main USSD request processor
//    * This is called by your controller for every USSD interaction
//    */
//   async processUSSDRequest(requestData) {
//     try {
//       const { sessionID, msisdn, userData, newSession } = requestData;

//       // Get or create session
//       let sessionData = this.sessions.get(sessionID) || {
//         step: 'MENU',
//         phoneNumber: msisdn,
//       };

//       // Handle new session
//       if (newSession) {
//         sessionData = {
//           step: 'MENU',
//           phoneNumber: msisdn,
//         };
//         this.sessions.set(sessionID, sessionData);

//         return {
//           userID: requestData.userID,
//           sessionID: requestData.sessionID,
//           message: 'Welcome to eBallot Voting\n\n1. Enter Contestant Code\n2. Browse Contests\n3. Check Vote Status\n4. Help',
//           continueSession: true,
//           msisdn: requestData.msisdn,
//         };
//       }

//       const userInput = userData?.trim();

//       // Handle cancel at any point
//       if (userInput === '0' && sessionData.step !== 'MENU') {
//         this.sessions.delete(sessionID);
//         return {
//           userID: requestData.userID,
//           sessionID: requestData.sessionID,
//           message: 'Transaction cancelled. Dial *928*928# to start again.',
//           continueSession: false,
//           msisdn: requestData.msisdn,
//         };
//       }

//       // ✅ ROUTE TO APPROPRIATE HANDLER BASED ON STEP
//       switch (sessionData.step) {
//         case 'MENU':
//           return this.handleMainMenu(userInput, sessionData, requestData);

//         case 'ENTER_CODE':
//           return await this.handleContestantCode(userInput, sessionData, requestData);

//         case 'CONFIRM_VOTE':
//           // ✨ THIS IS WHERE YOU CALL handleVoteConfirmation!
//           return await this.handleVoteConfirmation(userInput, sessionData, requestData);

//         default:
//           this.sessions.delete(sessionID);
//           return {
//             userID: requestData.userID,
//             sessionID: requestData.sessionID,
//             message: 'Session expired. Dial *928*928# to start again.',
//             continueSession: false,
//             msisdn: requestData.msisdn,
//           };
//       }

//     } catch (error) {
//       console.error('❌ USSD processing error:', error);
      
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'An error occurred. Please try again later.',
//         continueSession: false,
//         msisdn: requestData.msisdn,
//       };
//     }
//   }

//   /**
//    * Handle main menu selection
//    */
//   handleMainMenu(userInput, sessionData, requestData) {
//     if (userInput === '1') {
//       // User wants to enter contestant code
//       sessionData.step = 'ENTER_CODE';
//       this.sessions.set(requestData.sessionID, sessionData);

//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'Enter contestant code:\n\nExample: BA001\n\n0. Back to Menu',
//         continueSession: true,
//         msisdn: requestData.msisdn,
//       };
//     } 
//     else if (userInput === '2') {
//       // Browse contests
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'Browse contests feature coming soon!\n\nDial *928*928# to try again.',
//         continueSession: false,
//         msisdn: requestData.msisdn,
//       };
//     }
//     else {
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'Invalid option. Please dial *928*928# to try again.',
//         continueSession: false,
//         msisdn: requestData.msisdn,
//       };
//     }
//   }

//   /**
//    * Handle contestant code input
//    */
//   async handleContestantCode(userInput, sessionData, requestData) {
//     const prisma = require('../config/database');

//     try {
//       console.log('🔍 Looking up contestant code:', userInput);

//       // Look up contestant by code
//       const contestant = await prisma.contestant.findFirst({
//         where: {
//           contestantCode: userInput.toUpperCase(),
//           status: 'ACTIVE',
//         },
//         include: {
//           contest: {
//             include: {
//               category: true,
//             },
//           },
//         },
//       });

//       if (!contestant) {
//         return {
//           userID: requestData.userID,
//           sessionID: requestData.sessionID,
//           message: 
//             `Contestant code "${userInput}" not found.\n\n` +
//             `Please check and try again.\n\n` +
//             `0. Back to Menu`,
//           continueSession: true,
//           msisdn: requestData.msisdn,
//         };
//       }

//       console.log('✅ Contestant found:', contestant.name);

//       // Check if contest is active
//       if (contestant.contest.status !== 'ACTIVE' || contestant.contest.isPaused) {
//         return {
//           userID: requestData.userID,
//           sessionID: requestData.sessionID,
//           message: 
//             `Sorry, voting for this contest is currently closed.\n\n` +
//             `Dial *928*928# to try another contest.`,
//           continueSession: false,
//           msisdn: requestData.msisdn,
//         };
//       }

//       // Calculate vote details
//       const voteCount = 1; // Default to 1 vote
//       const totalAmount = contestant.contest.votePrice * voteCount;

//       // Store contestant details in session
//       sessionData.contestant = contestant;
//       sessionData.contest = contestant.contest;
//       sessionData.voteCount = voteCount;
//       sessionData.step = 'CONFIRM_VOTE'; // ✨ Move to confirmation step
//       sessionData.confirmationMessage = 
//         `Vote for: ${contestant.name}\n\n` +
//         `Contest: ${contestant.contest.title}\n` +
//         `Category: ${contestant.contest.category?.name || 'N/A'}\n` +
//         `Votes: ${voteCount}\n` +
//         `Total: GHS ${totalAmount.toFixed(2)}\n\n` +
//         `1. Confirm\n` +
//         `0. Cancel`;

//       this.sessions.set(requestData.sessionID, sessionData);

//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: sessionData.confirmationMessage,
//         continueSession: true,
//         msisdn: requestData.msisdn,
//       };

//     } catch (error) {
//       console.error('❌ Error looking up contestant:', error);
      
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'An error occurred. Please try again.\n\n0. Back to Menu',
//         continueSession: true,
//         msisdn: requestData.msisdn,
//       };
//     }
//   }


//   /**
//    * Handle new USSD session
//    */
//   handleNewSession(sessionID, msisdn, userID, network) {
//     const message = "Welcome to eBallot Voting\n\n" +
//       "1. Enter Contestant Code\n" +
//       "2. Browse Contests\n" +
//       "3. Check Vote Status\n" +
//       "4. Help";
    
//     const continueSession = true;

//     const currentState = {
//       sessionID,
//       msisdn,
//       userID,
//       network,
//       message,
//       level: 1,
//       page: 1,
//     };

//     const userResponseTracker = [{ ...currentState }];
//     cache.put(sessionID, userResponseTracker, 600000); // 10 minutes cache

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession,
//       msisdn
//     };
//   }

//   /**
//    * Handle main menu selection
//    */
//   handleMainMenu(sessionID, userID, msisdn, userData, network, userResponseTracker) {
//     let message;
//     let continueSession;
//     let level;

//     switch (userData) {
//       case '1':
//         // Enter Contestant Code
//         message = "Enter contestant code:\n\n" +
//           "Example: BA001\n\n" +
//           "0. Back to Menu";
//         continueSession = true;
//         level = 10;
//         break;

//       case '2':
//         // Browse Contests
//         message = "Select a contest to vote:\n" +
//           "1. Best Artist 2025\n" +
//           "2. Miss Ghana 2025\n" +
//           "3. Best Chef Contest\n\n" +
//           "0. Back";
//         continueSession = true;
//         level = 2;
//         break;

//       case '3':
//         message = "Enter your vote reference number to check status:";
//         continueSession = true;
//         level = 5;
//         break;

//       case '4':
//         message = "eBallot - Secure Mobile Voting\n" +
//           "Vote for your favorite contestants via USSD.\n" +
//           "Charges apply per vote.\n\n" +
//           "0. Back to Menu";
//         continueSession = true;
//         level = 1;
//         break;

//       case '0':
//         message = "Thank you for using eBallot!";
//         continueSession = false;
//         level = 0;
//         break;

//       default:
//         message = "Invalid option. Please try again.\n\n" +
//           "1. Enter Contestant Code\n" +
//           "2. Browse Contests\n" +
//           "3. Check Vote Status\n" +
//           "4. Help";
//         continueSession = true;
//         level = 1;
//         break;
//     }

//     const currentState = {
//       sessionID,
//       userID,
//       level,
//       msisdn,
//       message,
//       userData,
//       network,
//       page: 1,
//     };

//     userResponseTracker.push({ ...currentState });
//     cache.put(sessionID, userResponseTracker, 600000);

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession,
//       msisdn
//     };
//   }

//   /**
//    * Handle contestant code entry
//    */
//   // async handleCodeEntry(sessionID, userID, msisdn, userData, network, userResponseTracker) {
//   //   if (userData === '0') {
//   //     // Back to main menu
//   //     return this.handleNewSession(sessionID, msisdn, userID, network);
//   //   }

//   //   // Clean and validate code format
//   //   const code = userData.trim().toUpperCase();
    
//   //   // Basic validation - codes should be alphanumeric, 3-10 characters
//   //   if (!/^[A-Z0-9]{3,10}$/i.test(code)) {
//   //     const message = "Invalid code format.\n" +
//   //       "Please enter a valid contestant code.\n\n" +
//   //       "Example: BA001\n\n" +
//   //       "0. Back to Menu";

//   //     const currentState = {
//   //       sessionID,
//   //       userID,
//   //       level: 10,
//   //       msisdn,
//   //       message,
//   //       userData,
//   //       network,
//   //     };

//   //     userResponseTracker.push({ ...currentState });
//   //     cache.put(sessionID, userResponseTracker, 600000);

//   //     return {
//   //       userID,
//   //       sessionID,
//   //       message,
//   //       continueSession: true,
//   //       msisdn
//   //     };
//   //   }

//   //   try {
//   //     // Look up contestant by code with all necessary details
//   //     const contestant = await prisma.contestant.findUnique({
//   //       where: { contestantCode: code },
//   //       include: {
//   //         category: {
//   //           include: {
//   //             contest: {
//   //               select: {
//   //                 id: true,
//   //                 title: true,
//   //                 votePrice: true,
//   //                 status: true,
//   //                 isPaused: true,
//   //               }
//   //             }
//   //           }
//   //         }
//   //       }
//   //     });

//   //     if (!contestant) {
//   //       const message = `Code not found: ${code}\n\n` +
//   //         "Please check the code and try again.\n\n" +
//   //         "1. Try Again\n" +
//   //         "0. Back to Menu";

//   //       const currentState = {
//   //         sessionID,
//   //         userID,
//   //         level: 10,
//   //         msisdn,
//   //         message,
//   //         userData,
//   //         network,
//   //       };

//   //       userResponseTracker.push({ ...currentState });
//   //       cache.put(sessionID, userResponseTracker, 600000);

//   //       return {
//   //         userID,
//   //         sessionID,
//   //         message,
//   //         continueSession: true,
//   //         msisdn
//   //       };
//   //     }

//   //     // Check if contest is active
//   //     const contest = contestant.category.contest;
//   //     if (contest.status !== 'ACTIVE' || contest.isPaused) {
//   //       const message = `Sorry, voting is currently closed for:\n` +
//   //         `${contest.title}\n\n` +
//   //         "1. Try Another Code\n" +
//   //         "0. Back to Menu";

//   //       const currentState = {
//   //         sessionID,
//   //         userID,
//   //         level: 10,
//   //         msisdn,
//   //         message,
//   //         userData,
//   //         network,
//   //       };

//   //       userResponseTracker.push({ ...currentState });
//   //       cache.put(sessionID, userResponseTracker, 600000);

//   //       return {
//   //         userID,
//   //         sessionID,
//   //         message,
//   //         continueSession: true,
//   //         msisdn
//   //       };
//   //     }

//   //     // Show confirmation with full details
//   //     const message = `Vote for: ${contestant.name}\n\n` +
//   //       `Contest: ${contest.title}\n` +
//   //       `Category: ${contestant.category.name}\n` +
//   //       `Price: GHS ${contest.votePrice.toFixed(2)} per vote\n\n` +
//   //       `1. Continue\n` +
//   //       `0. Cancel`;

//   //     const currentState = {
//   //       sessionID,
//   //       userID,
//   //       level: 11, // Code confirmation level
//   //       msisdn,
//   //       message,
//   //       userData,
//   //       network,
//   //       contestantId: contestant.id,
//   //       contestantName: contestant.name,
//   //       contestantCode: code,
//   //       contestId: contest.id,
//   //       contestTitle: contest.title,
//   //       categoryId: contestant.category.id,
//   //       categoryName: contestant.category.name,
//   //       votePrice: contest.votePrice,
//   //     };

//   //     userResponseTracker.push({ ...currentState });
//   //     cache.put(sessionID, userResponseTracker, 600000);

//   //     return {
//   //       userID,
//   //       sessionID,
//   //       message,
//   //       continueSession: true,
//   //       msisdn
//   //     };
//   //   } catch (error) {
//   //     console.error('Code entry error:', error);
      
//   //     const message = "An error occurred.\n" +
//   //       "Please try again.\n\n" +
//   //       "1. Try Again\n" +
//   //       "0. Back to Menu";

//   //     const currentState = {
//   //       sessionID,
//   //       userID,
//   //       level: 10,
//   //       msisdn,
//   //       message,
//   //       userData,
//   //       network,
//   //     };

//   //     userResponseTracker.push({ ...currentState });
//   //     cache.put(sessionID, userResponseTracker, 600000);

//   //     return {
//   //       userID,
//   //       sessionID,
//   //       message,
//   //       continueSession: true,
//   //       msisdn
//   //     };
//   //   }
//   // }

//   async handleCodeEntry(sessionID, userID, msisdn, userData, network, userResponseTracker) {
//     if (userData === '0') {
//       // Back to main menu
//       return this.handleNewSession(sessionID, msisdn, userID, network);
//     }

//     // Clean and validate code format
//     const code = userData.trim().toUpperCase();
    
//     // Basic validation - codes should be alphanumeric, 3-10 characters
//     if (!/^[A-Z0-9]{3,10}$/i.test(code)) {
//       const message = "Invalid code format.\n" +
//         "Please enter a valid contestant code.\n\n" +
//         "Example: BA001\n\n" +
//         "0. Back to Menu";

//       const currentState = {
//         sessionID,
//         userID,
//         level: 10,
//         msisdn,
//         message,
//         userData,
//         network,
//       };

//       userResponseTracker.push({ ...currentState });
//       cache.put(sessionID, userResponseTracker, 600000);

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     }

//     try {
//       console.log(`🔍 Looking up contestant code: ${code}`); // Debug log

//       // Look up contestant by code with all necessary details
//       const contestant = await prisma.contestant.findUnique({
//         where: { contestantCode: code },
//         include: {
//           category: {
//             include: {
//               contest: {
//                 select: {
//                   id: true,
//                   title: true,
//                   votePrice: true,
//                   status: true,
//                   isPaused: true,
//                 }
//               }
//             }
//           }
//         }
//       });

//       console.log(`📊 Database result for ${code}:`, contestant ? 'FOUND' : 'NOT FOUND'); // Debug log

//       if (!contestant) {
//         const message = `Code not found: ${code}\n\n` +
//           "Please check the code and try again.\n\n" +
//           "1. Try Again\n" +
//           "0. Back to Menu";

//         const currentState = {
//           sessionID,
//           userID,
//           level: 10,
//           msisdn,
//           message,
//           userData,
//           network,
//         };

//         userResponseTracker.push({ ...currentState });
//         cache.put(sessionID, userResponseTracker, 600000);

//         return {
//           userID,
//           sessionID,
//           message,
//           continueSession: true,
//           msisdn
//         };
//       }

//       // Check if contest is active
//       const contest = contestant.category.contest;
//       if (contest.status !== 'ACTIVE' || contest.isPaused) {
//         const message = `Sorry, voting is currently closed for:\n` +
//           `${contest.title}\n\n` +
//           "1. Try Another Code\n" +
//           "0. Back to Menu";

//         const currentState = {
//           sessionID,
//           userID,
//           level: 10,
//           msisdn,
//           message,
//           userData,
//           network,
//         };

//         userResponseTracker.push({ ...currentState });
//         cache.put(sessionID, userResponseTracker, 600000);

//         return {
//           userID,
//           sessionID,
//           message,
//           continueSession: true,
//           msisdn
//         };
//       }

//       // Show confirmation with full details
//       const message = `Vote for: ${contestant.name}\n\n` +
//         `Contest: ${contest.title}\n` +
//         `Category: ${contestant.category.name}\n` +
//         `Price: GHS ${contest.votePrice.toFixed(2)} per vote\n\n` +
//         `1. Continue\n` +
//         `0. Cancel`;

//       const currentState = {
//         sessionID,
//         userID,
//         level: 11, // Code confirmation level
//         msisdn,
//         message,
//         userData,
//         network,
//         contestantId: contestant.id,
//         contestantName: contestant.name,
//         contestantCode: code,
//         contestId: contest.id,
//         contestTitle: contest.title,
//         categoryId: contestant.category.id,
//         categoryName: contestant.category.name,
//         votePrice: contest.votePrice,
//       };

//       userResponseTracker.push({ ...currentState });
//       cache.put(sessionID, userResponseTracker, 600000);

//       console.log(`✅ Code lookup successful - returning confirmation screen`); // Debug log

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     } catch (error) {
//       console.error('❌ Code entry error:', error);
      
//       const message = "An error occurred.\n" +
//         "Please try again.\n\n" +
//         "1. Try Again\n" +
//         "0. Back to Menu";

//       const currentState = {
//         sessionID,
//         userID,
//         level: 10,
//         msisdn,
//         message,
//         userData,
//         network,
//       };

//       userResponseTracker.push({ ...currentState });
//       cache.put(sessionID, userResponseTracker, 600000);

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     }
//   }

//   /**
//    * Handle code confirmation
//    */
//   handleCodeConfirmation(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
//     if (userData === '0') {
//       // Cancel - back to main menu
//       return this.handleNewSession(sessionID, msisdn, userID, network);
//     }

//     if (userData === '1') {
//       // Continue to amount entry
//       const message = `Enter number of votes:\n\n` +
//         `Price: GHS ${lastResponse.votePrice.toFixed(2)} per vote\n` +
//         `Min: 1 vote\n\n` +
//         `0. Cancel`;

//       const currentState = {
//         sessionID,
//         userID,
//         level: 12, // Code amount entry level
//         msisdn,
//         message,
//         userData,
//         network,
//         contestantId: lastResponse.contestantId,
//         contestantName: lastResponse.contestantName,
//         contestantCode: lastResponse.contestantCode,
//         contestId: lastResponse.contestId,
//         contestTitle: lastResponse.contestTitle,
//         categoryId: lastResponse.categoryId,
//         categoryName: lastResponse.categoryName,
//         votePrice: lastResponse.votePrice,
//       };

//       userResponseTracker.push({ ...currentState });
//       cache.put(sessionID, userResponseTracker, 600000);

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     }

//     // Invalid input
//     const message = "Invalid option.\n\n" +
//       `Vote for: ${lastResponse.contestantName}\n` +
//       `Contest: ${lastResponse.contestTitle}\n\n` +
//       `1. Continue\n` +
//       `0. Cancel`;

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession: true,
//       msisdn
//     };
//   }

//   /**
//    * Handle code amount entry and initiate payment
//    */
//   handleCodeAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
//     if (userData === '0') {
//       // Cancel - back to main menu
//       return this.handleNewSession(sessionID, msisdn, userID, network);
//     }

//     const voteCount = parseInt(userData);

//     if (isNaN(voteCount) || voteCount < 1 || voteCount > 100) {
//       const message = `Invalid number of votes.\n` +
//         `Please enter 1-100.\n\n` +
//         `Price: GHS ${lastResponse.votePrice.toFixed(2)} per vote\n\n` +
//         `0. Cancel`;

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     }

//     const amount = lastResponse.votePrice * voteCount;

//     // Store vote details for payment processing
//     const uniqueRef = `VOTE_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
//     cache.put(uniqueRef, {
//       msisdn,
//       amount,
//       network,
//       contestId: lastResponse.contestId,
//       contestTitle: lastResponse.contestTitle,
//       categoryId: lastResponse.categoryId,
//       categoryName: lastResponse.categoryName,
//       contestantId: lastResponse.contestantId,
//       contestantName: lastResponse.contestantName,
//       contestantCode: lastResponse.contestantCode,
//       voteCount,
//       sessionID,
//       method: 'code-entry', // Track that this was via code entry
//     }, 600000);

//     // Initiate payment
//     this.initiatePayment(msisdn, amount, network, uniqueRef).catch(err => {
//       console.error('Payment initiation error:', err);
//     });

//     const message = `Please approve GHS ${amount.toFixed(2)} payment.\n\n` +
//       `Voting for: ${lastResponse.contestantName}\n` +
//       `Contest: ${lastResponse.contestTitle}\n` +
//       `Category: ${lastResponse.categoryName}\n` +
//       `Votes: ${voteCount}\n` +
//       `Total: GHS ${amount.toFixed(2)}\n\n` +
//       `Approve on your phone.\n` +
//       `Ref: ${uniqueRef.substring(0, 12)}...`;

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession: false,
//       msisdn
//     };
//   }

//   /**
//    * Handle contest selection
//    */
//   handleContestSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
//     let message;
//     let continueSession;
//     let level;
//     let selectedContest;

//     switch (userData) {
//       case '1':
//         selectedContest = 'Best Artist 2025';
//         // TODO: Fetch contestants from database
//         message = `${selectedContest} - Select contestant:\n` +
//           "1. Sarkodie\n" +
//           "2. Stonebwoy\n" +
//           "3. Shatta Wale\n\n" +
//           "#. Next Page\n" +
//           "0. Back";
//         continueSession = true;
//         level = 3;
//         break;

//       case '2':
//         selectedContest = 'Miss Ghana 2025';
//         message = `${selectedContest} - Select contestant:\n` +
//           "1. Contestant A\n" +
//           "2. Contestant B\n" +
//           "3. Contestant C\n\n" +
//           "#. Next Page\n" +
//           "0. Back";
//         continueSession = true;
//         level = 3;
//         break;

//       case '3':
//         selectedContest = 'Best Chef Contest';
//         message = `${selectedContest} - Select contestant:\n` +
//           "1. Chef Nana\n" +
//           "2. Chef Kofi\n" +
//           "3. Chef Ama\n\n" +
//           "0. Back";
//         continueSession = true;
//         level = 3;
//         break;

//       case '0':
//         // Go back to main menu
//         return this.handleNewSession(sessionID, msisdn, userID, network);

//       default:
//         message = "Invalid option. Please select a valid contest.\n\n" +
//           "1. Best Artist 2025\n" +
//           "2. Miss Ghana 2025\n" +
//           "3. Best Chef Contest\n\n" +
//           "0. Back";
//         continueSession = true;
//         level = 2;
//         break;
//     }

//     const currentState = {
//       sessionID,
//       userID,
//       level,
//       msisdn,
//       message,
//       userData,
//       network,
//       page: 1,
//       selectedContest,
//     };

//     userResponseTracker.push({ ...currentState });
//     cache.put(sessionID, userResponseTracker, 600000);

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession,
//       msisdn
//     };
//   }

//   /**
//    * Handle contestant selection
//    */
//   handleContestantSelection(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
//     let message;
//     let continueSession;
//     let level;
//     let selectedContestant;

//     if (userData === '0') {
//       // Go back to contest selection
//       message = "Select a contest to vote:\n" +
//         "1. Best Artist 2025\n" +
//         "2. Miss Ghana 2025\n" +
//         "3. Best Chef Contest\n\n" +
//         "0. Back";
//       level = 2;
//       continueSession = true;
//     } else if (userData === '#') {
//       // Handle pagination if needed
//       message = "Next page of contestants...\n" +
//         "4. Contestant D\n" +
//         "5. Contestant E\n\n" +
//         "*. Previous Page\n" +
//         "0. Back";
//       level = 3;
//       continueSession = true;
//     } else if (['1', '2', '3', '4', '5'].includes(userData)) {
//       // Valid contestant selection
//       selectedContestant = userData;
//       message = `Enter amount to vote (Min: GHS 1.00):\n\n` +
//         "Vote costs apply.\n" +
//         "0. Cancel";
//       level = 4;
//       continueSession = true;
//     } else {
//       message = "Invalid selection. Please try again.\n\n" +
//         "1. Contestant A\n" +
//         "2. Contestant B\n" +
//         "3. Contestant C\n\n" +
//         "0. Back";
//       level = 3;
//       continueSession = true;
//     }

//     const currentState = {
//       sessionID,
//       userID,
//       level,
//       msisdn,
//       message,
//       userData,
//       network,
//       page: lastResponse.page || 1,
//       selectedContest: lastResponse.selectedContest,
//       selectedContestant,
//     };

//     userResponseTracker.push({ ...currentState });
//     cache.put(sessionID, userResponseTracker, 600000);

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession,
//       msisdn
//     };
//   }

//   /**
//    * Handle amount entry and initiate payment
//    */
//   handleAmountEntry(sessionID, userID, msisdn, userData, network, userResponseTracker, lastResponse) {
//     if (userData === '0') {
//       // Cancel and go back to main menu
//       return this.handleNewSession(sessionID, msisdn, userID, network);
//     }

//     const amount = parseFloat(userData);

//     if (isNaN(amount) || amount < 1) {
//       const message = "Invalid amount. Please enter a valid amount (Min: GHS 1.00):\n\n0. Cancel";
      
//       const currentState = {
//         sessionID,
//         userID,
//         level: 4,
//         msisdn,
//         message,
//         userData,
//         network,
//         page: lastResponse.page || 1,
//         selectedContest: lastResponse.selectedContest,
//         selectedContestant: lastResponse.selectedContestant,
//       };

//       userResponseTracker.push({ ...currentState });
//       cache.put(sessionID, userResponseTracker, 600000);

//       return {
//         userID,
//         sessionID,
//         message,
//         continueSession: true,
//         msisdn
//       };
//     }

//     // Initiate mobile money payment
//     const uniqueRef = `VOTE_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
//     // Store payment reference in cache
//     cache.put(uniqueRef, {
//       msisdn,
//       amount,
//       network,
//       selectedContest: lastResponse.selectedContest,
//       selectedContestant: lastResponse.selectedContestant,
//       sessionID,
//       method: 'menu-browse', // Track that this was via menu browse
//     }, 600000);

//     // Initiate payment (fire and forget - handle response in webhook)
//     this.initiatePayment(msisdn, amount, network, uniqueRef).catch(err => {
//       console.error('Payment initiation error:', err);
//     });

//     const message = `Please approve GHS ${amount.toFixed(2)} payment on your phone.\n\n` +
//       `Voting for: ${lastResponse.selectedContest}\n` +
//       `Contestant: ${lastResponse.selectedContestant}\n\n` +
//       `Dial *170# if prompt doesn't appear.\n` +
//       `Ref: ${uniqueRef.substring(0, 12)}...`;

//     return {
//       userID,
//       sessionID,
//       message,
//       continueSession: false,
//       msisdn
//     };
//   }

//   /**
//    * Initiate Arkesel payment
//    */
//   async initiatePayment(accountNumber, amount, network, merchantReference) {
//     try {
//       const paymentRequest = {
//         account_number: this.formatPhoneNumber(accountNumber),
//         merchant_reference: merchantReference,
//         channel: "mobile-money",
//         provider: network.toLowerCase(),
//         transaction_type: "debit",
//         amount: amount,
//         purpose: "voting payment",
//         service_name: "eBallot Voting",
//         currency: "GHS",
//       };

//       const response = await axios({
//         method: 'post',
//         url: `${this.paymentBaseUrl}/payment/charge/initiate`,
//         data: paymentRequest,
//         headers: {
//           'api-key': this.apiKey,
//           'Content-Type': 'application/json',
//         }
//       });

//       console.log('✅ Payment initiated:', response.data);
//       return response.data;
//     } catch (error) {
//       console.error('❌ Payment initiation error:', error.response?.data || error.message);
//       throw error;
//     }
//   }

//   /**
//    * Verify Arkesel payment
//    */
//   async verifyPayment(transactionRef) {
//     try {
//       const response = await axios({
//         method: 'get',
//         url: `${this.paymentBaseUrl}/verify/transaction/${transactionRef}`,
//         headers: {
//           'api-key': this.apiKey,
//         }
//       });

//       return response.data;
//     } catch (error) {
//       console.error('Payment verification error:', error.response?.data || error.message);
//       throw error;
//     }
//   }

//   /**
//    * Send SMS notification via Arkesel
//    */
//   async sendSMS(phoneNumber, message) {
//     try {
//       const response = await axios.post(
//         `${this.baseUrl}/sms/send`,
//         {
//           sender: 'eBallot',
//           recipients: [this.formatPhoneNumber(phoneNumber)],
//           message: message,
//         },
//         {
//           headers: {
//             'api-key': this.apiKey,
//             'Content-Type': 'application/json',
//           },
//         }
//       );

//       return response.data;
//     } catch (error) {
//       console.error('SMS send error:', error.response?.data || error.message);
//       throw error;
//     }
//   }

//   /**
//    * Format phone number for Arkesel (international format)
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
//    */
//   detectNetwork(phoneNumber) {
//     const formatted = this.formatPhoneNumber(phoneNumber);
//     const prefix = formatted.substring(3, 5);

//     if (['24', '25', '54', '55', '59'].includes(prefix)) {
//       return 'mtn';
//     } else if (['20', '50'].includes(prefix)) {
//       return 'vodafone';
//     } else if (['26', '27', '56', '57'].includes(prefix)) {
//       return 'airteltigo';
//     }

//     return 'mtn'; // Default
//   }

//   /**
//    * Get USSD shortcode
//    */
//   getShortcode() {
//     return this.shortcode;
//   }

//   /**
//    * Error response helper
//    */
//   errorResponse(userID, sessionID, msisdn, message = 'An error occurred. Please try again.') {
//     return {
//       userID: userID || '',
//       sessionID: sessionID || '',
//       message,
//       continueSession: false,
//       msisdn: msisdn || ''
//     };
//   }

//   /**
//    * Clear session cache
//    */
//   clearSession(sessionID) {
//     cache.del(sessionID);
//   }

//   /**
//  * Handle vote confirmation and payment initiation
//  * UPDATED: Now uses Paystack for payment instead of Arkesel
//  */
// // async handleVoteConfirmation(userInput, sessionData, requestData) {
// //   const prisma = require('../config/database');
// //   const PaymentService = require('./payment.service');

// //   if (userInput === '1') {
// //     try {
// //       console.log('✅ User confirmed vote. Creating vote record...');

// //       // Create vote record in database
// //       const vote = await prisma.vote.create({
// //         data: {
// //           contestantId: sessionData.contestant.id,
// //           contestId: sessionData.contest.id,
// //           voteCount: sessionData.voteCount || 1,
// //           voterPhone: sessionData.phoneNumber,
// //           status: 'PENDING',
// //           voterName: `USSD-${sessionData.phoneNumber.slice(-4)}`,
// //         },
// //       });

// //       console.log('📝 Vote created:', vote.id);

// //       // Calculate amount
// //       const amount = sessionData.contest.votePrice * (sessionData.voteCount || 1);

// //       // ✨ NEW: Use Paystack for payment instead of Arkesel
// //       try {
// //         console.log('💳 Initiating Paystack payment for USSD vote...');
        
// //         const paymentResult = await PaymentService.initializePaystackPayment(
// //           vote.id,
// //           sessionData.phoneNumber
// //         );

// //         console.log('✅ Paystack payment initialized:', paymentResult.reference);

// //         // Update session
// //         sessionData.step = 'PAYMENT_INITIATED';
// //         sessionData.voteId = vote.id;
// //         sessionData.paymentReference = paymentResult.reference;
// //         sessionData.paymentUrl = paymentResult.authorizationUrl;

// //         // Return success message with instructions
// //         return {
// //           userID: requestData.userID,
// //           sessionID: requestData.sessionID,
// //           message: 
// //             `Payment Initiated!\n\n` +
// //             `Amount: GHS ${amount.toFixed(2)}\n` +
// //             `Reference: ${paymentResult.reference}\n\n` +
// //             `You will receive a payment prompt on your phone shortly.\n\n` +
// //             `Please approve the payment to complete your vote.\n\n` +
// //             `Thank you!`,
// //           continueSession: false, // End USSD session
// //           msisdn: requestData.msisdn,
// //         };

// //       } catch (paymentError) {
// //         console.error('❌ Payment initiation failed:', paymentError);

// //         // Delete the vote if payment fails
// //         await prisma.vote.delete({ where: { id: vote.id } });

// //         return {
// //           userID: requestData.userID,
// //           sessionID: requestData.sessionID,
// //           message: 
// //             `Payment Error\n\n` +
// //             `Unable to initiate payment at this time.\n\n` +
// //             `Please try again later or vote via our website.\n\n` +
// //             `Dial *928*928# to try again.`,
// //           continueSession: false,
// //           msisdn: requestData.msisdn,
// //         };
// //       }

// //     } catch (error) {
// //       console.error('❌ Vote creation failed:', error);

// //       return {
// //         userID: requestData.userID,
// //         sessionID: requestData.sessionID,
// //         message: 'An error occurred. Please try again.\n\nDial *928*928# to retry.',
// //         continueSession: false,
// //         msisdn: requestData.msisdn,
// //       };
// //     }

// //   } else if (userInput === '0') {
// //     // Cancel
// //     this.sessions.delete(requestData.sessionID);
// //     return {
// //       userID: requestData.userID,
// //       sessionID: requestData.sessionID,
// //       message: 'Vote cancelled. Thank you!',
// //       continueSession: false,
// //       msisdn: requestData.msisdn,
// //     };

// //   } else {
// //     // Invalid input
// //     return {
// //       userID: requestData.userID,
// //       sessionID: requestData.sessionID,
// //       message: 
// //         `Invalid option.\n\n` +
// //         `${sessionData.confirmationMessage}\n\n` +
// //         `1. Confirm\n` +
// //         `0. Cancel`,
// //       continueSession: true,
// //       msisdn: requestData.msisdn,
// //     };
// //   }
// // }

//  /**
//    * Handle vote confirmation
//    * ✨ THIS IS THE METHOD YOU ASKED ABOUT!
//    * It's called when sessionData.step === 'CONFIRM_VOTE'
//    */
//   async handleVoteConfirmation(userInput, sessionData, requestData) {
//     const prisma = require('../config/database');
//     const PaymentService = require('./payment.service');

//     if (userInput === '1') {
//       try {
//         console.log('✅ User confirmed vote. Creating vote record...');

//         // Create vote record in database
//         const vote = await prisma.vote.create({
//           data: {
//             contestantId: sessionData.contestant.id,
//             contestId: sessionData.contest.id,
//             voteCount: sessionData.voteCount || 1,
//             voterPhone: sessionData.phoneNumber,
//             status: 'PENDING',
//             voterName: `USSD-${sessionData.phoneNumber.slice(-4)}`,
//           },
//         });

//         console.log('📝 Vote created:', vote.id);

//         // Calculate amount
//         const amount = sessionData.contest.votePrice * (sessionData.voteCount || 1);

//         // ✨ Initiate Paystack payment
//         try {
//           console.log('💳 Initiating Paystack payment...');
          
//           const paymentResult = await PaymentService.initializePaystackPayment(
//             vote.id,
//             sessionData.phoneNumber
//           );

//           console.log('✅ Payment initialized:', paymentResult.reference);

//           // Clean up session
//           this.sessions.delete(requestData.sessionID);

//           // ✅ RETURN SUCCESS MESSAGE WITH PAYMENT LINK
//           return {
//             userID: requestData.userID,
//             sessionID: requestData.sessionID,
//             message: 
//               `✅ Vote Recorded!\n\n` +
//               `${sessionData.contestant.name}\n` +
//               `GHS ${amount.toFixed(2)}\n\n` +
//               `📱 Payment link sent via SMS.\n` +
//               `Check your phone!\n\n` +
//               `Ref: ${paymentResult.reference.substring(0, 20)}...`,
//             continueSession: false,
//             msisdn: requestData.msisdn,
//           };

//         } catch (paymentError) {
//           console.error('❌ Payment failed:', paymentError);

//           // Delete vote if payment fails
//           await prisma.vote.delete({ where: { id: vote.id } });

//           return {
//             userID: requestData.userID,
//             sessionID: requestData.sessionID,
//             message: 
//               `Payment Error\n\n` +
//               `Unable to process payment.\n\n` +
//               `Please try again.\n\n` +
//               `Dial *928*928#`,
//             continueSession: false,
//             msisdn: requestData.msisdn,
//           };
//         }

//       } catch (error) {
//         console.error('❌ Vote creation failed:', error);

//         return {
//           userID: requestData.userID,
//           sessionID: requestData.sessionID,
//           message: 'An error occurred.\n\nDial *928*928# to try again.',
//           continueSession: false,
//           msisdn: requestData.msisdn,
//         };
//       }

//     } else if (userInput === '0') {
//       // User cancelled
//       this.sessions.delete(requestData.sessionID);
      
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 'Vote cancelled.\n\nThank you!',
//         continueSession: false,
//         msisdn: requestData.msisdn,
//       };

//     } else {
//       // Invalid input - show confirmation again
//       return {
//         userID: requestData.userID,
//         sessionID: requestData.sessionID,
//         message: 
//           `Invalid option.\n\n` +
//           `${sessionData.confirmationMessage}`,
//         continueSession: true,
//         msisdn: requestData.msisdn,
//       };
//     }
//   }

// }

// module.exports = new ArkeselService();


const axios = require('axios');
const cache = require('memory-cache');
const prisma = require('../config/database');

/**
 * Arkesel USSD Service
 * Handles USSD voting and payment integration with Paystack
 * API Documentation: https://developers.arkesel.com
 */
class ArkeselService {
  constructor() {
    this.sessions = new Map(); // ✅ Session storage for USSD flow
    this.apiKey = process.env.ARKESEL_API_KEY || 'ZmZpakpWQllTbE9FdkpTbE5pQlc';
    this.shortcode = process.env.ARKESEL_SHORTCODE || '*928*928#';
    this.baseUrl = 'https://sms.arkesel.com/api/v2';
    this.senderId = process.env.ARKESEL_SENDER_ID || 'eBallot';

    console.log('✅ ArkeselService initialized');
  }

  /**
   * Main USSD request processor
   * This is called by your controller for every USSD interaction
   */
  async processUSSDRequest(requestData) {
    try {
      const { sessionID, msisdn, userData, newSession, userID } = requestData;

      console.log('📱 Processing USSD request:', {
        sessionID,
        msisdn,
        userData,
        newSession,
      });

      // Get or create session
      let sessionData = this.sessions.get(sessionID) || {
        step: 'MENU',
        phoneNumber: msisdn,
      };

      // Handle new session
      if (newSession) {
        sessionData = {
          step: 'MENU',
          phoneNumber: msisdn,
        };
        this.sessions.set(sessionID, sessionData);

        console.log('✅ New session created:', sessionID);

        return {
          userID: userID,
          sessionID: sessionID,
          message: 
            'Welcome to eBallot Voting\n\n' +
            '1. Enter Contestant Code\n' +
            '2. Check Vote Status\n' +
            '3. Help',
          continueSession: true,
          msisdn: msisdn,
        };
      }

      const userInput = userData?.trim();

      // Handle cancel at any point
      if (userInput === '0' && sessionData.step !== 'MENU') {
        this.sessions.delete(sessionID);
        console.log('❌ User cancelled transaction');
        
        return {
          userID: userID,
          sessionID: sessionID,
          message: 'Transaction cancelled.\n\nDial *928*928# to start again.',
          continueSession: false,
          msisdn: msisdn,
        };
      }

      // ✅ ROUTE TO APPROPRIATE HANDLER BASED ON STEP
      console.log('🔀 Routing to handler for step:', sessionData.step);

      switch (sessionData.step) {
        case 'MENU':
          return this.handleMainMenu(userInput, sessionData, requestData);

        case 'ENTER_CODE':
          return await this.handleContestantCode(userInput, sessionData, requestData);

        case 'CONFIRM_VOTE':
          return await this.handleVoteConfirmation(userInput, sessionData, requestData);

        default:
          this.sessions.delete(sessionID);
          return {
            userID: userID,
            sessionID: sessionID,
            message: 'Session expired.\n\nDial *928*928# to start again.',
            continueSession: false,
            msisdn: msisdn,
          };
      }

    } catch (error) {
      console.error('❌ USSD processing error:', error);
      console.error('Error stack:', error.stack);
      
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 'An error occurred.\n\nPlease try again later.',
        continueSession: false,
        msisdn: requestData.msisdn,
      };
    }
  }

  /**
   * Handle main menu selection
   */
  handleMainMenu(userInput, sessionData, requestData) {
    console.log('📋 Main menu - User input:', userInput);

    if (userInput === '1') {
      // User wants to enter contestant code
      sessionData.step = 'ENTER_CODE';
      this.sessions.set(requestData.sessionID, sessionData);

      console.log('✅ Moving to ENTER_CODE step');

      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          'Enter contestant code:\n\n' +
          'Example: BA001\n\n' +
          '0. Back to Menu',
        continueSession: true,
        msisdn: requestData.msisdn,
      };
    } 
    else if (userInput === '2') {
      // Check vote status
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          'Check vote status:\n\n' +
          'Feature coming soon!\n\n' +
          'Dial *928*928# to vote.',
        continueSession: false,
        msisdn: requestData.msisdn,
      };
    }
    else if (userInput === '3') {
      // Help
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          'eBallot USSD Voting\n\n' +
          '1. Enter contestant code\n' +
          '2. Confirm your vote\n' +
          '3. Complete payment\n\n' +
          'For support:\n' +
          'Call: 0XX XXX XXXX\n\n' +
          'Dial *928*928# to vote.',
        continueSession: false,
        msisdn: requestData.msisdn,
      };
    }
    else {
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          'Invalid option.\n\n' +
          '1. Enter Contestant Code\n' +
          '2. Check Vote Status\n' +
          '3. Help',
        continueSession: true,
        msisdn: requestData.msisdn,
      };
    }
  }

  /**
   * Handle contestant code input
   */
  async handleContestantCode(userInput, sessionData, requestData) {
    try {
      console.log('🔍 Looking up contestant code:', userInput);

      // Look up contestant by code
      const contestant = await prisma.contestant.findFirst({
        where: {
          contestantCode: userInput.toUpperCase(),
          status: 'ACTIVE',
        },
        include: {
          contest: {
            include: {
              category: true,
            },
          },
        },
      });

      if (!contestant) {
        console.log('❌ Contestant not found:', userInput);

        return {
          userID: requestData.userID,
          sessionID: requestData.sessionID,
          message: 
            `Code "${userInput}" not found.\n\n` +
            `Please check and try again.\n\n` +
            `0. Back to Menu`,
          continueSession: true,
          msisdn: requestData.msisdn,
        };
      }

      console.log('✅ Contestant found:', contestant.name);

      // Check if contest is active
      if (contestant.contest.status !== 'ACTIVE' || contestant.contest.isPaused) {
        console.log('❌ Contest is not active');

        return {
          userID: requestData.userID,
          sessionID: requestData.sessionID,
          message: 
            `Sorry, voting for this contest is currently closed.\n\n` +
            `Dial *928*928# to try another contest.`,
          continueSession: false,
          msisdn: requestData.msisdn,
        };
      }

      // Calculate vote details
      const voteCount = 1; // Default to 1 vote
      const totalAmount = contestant.contest.votePrice * voteCount;

      console.log('💰 Vote details:', {
        contestant: contestant.name,
        voteCount,
        totalAmount,
      });

      // Store contestant details in session
      sessionData.contestant = contestant;
      sessionData.contest = contestant.contest;
      sessionData.voteCount = voteCount;
      sessionData.step = 'CONFIRM_VOTE'; // ✨ Move to confirmation step
      sessionData.confirmationMessage = 
        `Vote for: ${contestant.name}\n\n` +
        `Contest: ${contestant.contest.title}\n` +
        `Category: ${contestant.contest.category?.name || 'N/A'}\n` +
        `Votes: ${voteCount}\n` +
        `Total: GHS ${totalAmount.toFixed(2)}\n\n` +
        `1. Confirm\n` +
        `0. Cancel`;

      this.sessions.set(requestData.sessionID, sessionData);

      console.log('✅ Moving to CONFIRM_VOTE step');

      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: sessionData.confirmationMessage,
        continueSession: true,
        msisdn: requestData.msisdn,
      };

    } catch (error) {
      console.error('❌ Error looking up contestant:', error);
      
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          'An error occurred.\n\n' +
          'Please try again.\n\n' +
          '0. Back to Menu',
        continueSession: true,
        msisdn: requestData.msisdn,
      };
    }
  }

  /**
   * Handle vote confirmation and payment initiation
   * This is where the magic happens! ✨
   */
  async handleVoteConfirmation(userInput, sessionData, requestData) {
    const PaymentService = require('./payment.service');

    if (userInput === '1') {
      // User confirmed the vote
      try {
        console.log('✅ User confirmed vote. Creating vote record...');

        // Create vote record in database
        const vote = await prisma.vote.create({
          data: {
            contestantId: sessionData.contestant.id,
            contestId: sessionData.contest.id,
            voteCount: sessionData.voteCount || 1,
            voterPhone: sessionData.phoneNumber,
            status: 'PENDING',
            voterName: `USSD-${sessionData.phoneNumber.slice(-4)}`,
          },
        });

        console.log('📝 Vote created:', vote.id);

        // Calculate amount
        const amount = sessionData.contest.votePrice * (sessionData.voteCount || 1);

        // ✨ Initiate Paystack payment
        try {
          console.log('💳 Initiating Paystack payment via USSD...');
          
          const paymentResult = await PaymentService.initializePaystackPayment(
            vote.id,
            sessionData.phoneNumber
          );

          console.log('✅ Payment initialized:', paymentResult.reference);

          // Clean up session
          this.sessions.delete(requestData.sessionID);

          // ✅ SUCCESS! Return message with payment link
          return {
            userID: requestData.userID,
            sessionID: requestData.sessionID,
            message: 
              `✅ Vote Recorded!\n\n` +
              `${sessionData.contestant.name}\n` +
              `Amount: GHS ${amount.toFixed(2)}\n\n` +
              `📱 Payment link sent!\n` +
              `Check your SMS.\n\n` +
              `Ref: ${paymentResult.reference.substring(0, 18)}`,
            continueSession: false,
            msisdn: requestData.msisdn,
          };

        } catch (paymentError) {
          console.error('❌ Payment initialization failed:', paymentError);

          // Delete vote if payment fails
          await prisma.vote.delete({ where: { id: vote.id } });

          return {
            userID: requestData.userID,
            sessionID: requestData.sessionID,
            message: 
              `Payment Error\n\n` +
              `Unable to process.\n\n` +
              `Please try again.\n\n` +
              `Dial *928*928#`,
            continueSession: false,
            msisdn: requestData.msisdn,
          };
        }

      } catch (error) {
        console.error('❌ Vote creation failed:', error);

        return {
          userID: requestData.userID,
          sessionID: requestData.sessionID,
          message: 
            'An error occurred.\n\n' +
            'Dial *928*928# to try again.',
          continueSession: false,
          msisdn: requestData.msisdn,
        };
      }

    } else if (userInput === '0') {
      // User cancelled
      this.sessions.delete(requestData.sessionID);
      console.log('❌ User cancelled vote');
      
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 'Vote cancelled.\n\nThank you!',
        continueSession: false,
        msisdn: requestData.msisdn,
      };

    } else {
      // Invalid input - show confirmation again
      return {
        userID: requestData.userID,
        sessionID: requestData.sessionID,
        message: 
          `Invalid option.\n\n` +
          `${sessionData.confirmationMessage}`,
        continueSession: true,
        msisdn: requestData.msisdn,
      };
    }
  }

  /**
   * Send SMS via Arkesel
   * @param {String} to - Phone number
   * @param {String} message - SMS message
   * @returns {Object} - SMS response
   */
  async sendSMS(to, message) {
    try {
      const formattedPhone = this.formatPhoneNumber(to);
      
      if (!formattedPhone) {
        throw new Error('Invalid phone number format');
      }

      const response = await axios.post(
        `${this.baseUrl}/sms/send`,
        {
          sender: this.senderId,
          message: message,
          recipients: [formattedPhone],
        },
        {
          headers: {
            'api-key': this.apiKey,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('✅ SMS sent successfully to:', formattedPhone);
      return response.data;

    } catch (error) {
      console.error('❌ SMS sending failed:', error.response?.data || error.message);
      throw new Error('Failed to send SMS');
    }
  }

  /**
   * Format phone number to international format
   * @param {String} phone - Phone number
   * @returns {String} - Formatted phone number
   */
  formatPhoneNumber(phone) {
    if (!phone) return null;

    // Remove all non-numeric characters
    let cleaned = phone.replace(/\D/g, '');

    // Handle different formats
    if (cleaned.startsWith('233')) {
      return cleaned;
    } else if (cleaned.startsWith('0')) {
      return '233' + cleaned.substring(1);
    } else if (cleaned.length === 9) {
      return '233' + cleaned;
    }

    return null;
  }

  /**
   * Detect mobile network from phone number
   * @param {String} phone - Phone number
   * @returns {String} - Network name
   */
  detectNetwork(phone) {
    const cleaned = phone.replace(/\D/g, '');
    const prefix = cleaned.substring(cleaned.length - 9, cleaned.length - 7);

    // Ghana network prefixes
    if (['24', '25', '54', '55', '59'].includes(prefix)) return 'MTN';
    if (['20', '50', '57'].includes(prefix)) return 'VODAFONE';
    if (['26', '56', '57'].includes(prefix)) return 'AIRTELTIGO';

    return 'MTN'; // Default
  }

  /**
   * Get USSD shortcode
   * @returns {String} - USSD shortcode
   */
  getShortcode() {
    return this.shortcode;
  }
}

module.exports = new ArkeselService();