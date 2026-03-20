const axios = require('axios');
const prisma = require('../config/database');
const config = require('../config/env');
const { PAYMENT_STATUS, PAYMENT_METHODS } = require('../config/constants');
const AppsNmobileService = require('./appsnmobile.service');
const PaymentService = require('./payment.service');

/**
 * Reconciliation Service
 * Compares your DB payments against Paystack + AppsNmobile
 * and auto-completes any legitimate paid-but-not-counted votes
 */
class ReconciliationService {

  // ─── Paystack ─────────────────────────────────────────────────────────────

  /**
   * Fetch ALL successful transactions from Paystack for a date range
   * Handles pagination automatically
   */
  static async fetchPaystackTransactions(from, to) {
    const transactions = [];
    let page = 1;
    let hasMore = true;

    console.log(`📡 Fetching Paystack transactions from ${from} to ${to}...`);

    while (hasMore) {
      try {
        const response = await axios.get('https://api.paystack.co/transaction', {
          headers: { Authorization: `Bearer ${config.paystack.secretKey}` },
          params: {
            status:  'success',
            perPage: 100,
            page,
            from,
            to,
          },
        });

        const data   = response.data?.data || [];
        const meta   = response.data?.meta || {};

        transactions.push(...data);

        console.log(`  Page ${page}: fetched ${data.length} transactions (total so far: ${transactions.length})`);

        // Paystack meta tells us if there are more pages
        hasMore = meta.next !== null && meta.next !== undefined && data.length === 100;
        page++;

        // Safety cap
        if (page > 50) {
          console.warn('⚠️  Hit 50-page safety cap on Paystack fetch');
          hasMore = false;
        }
      } catch (error) {
        console.error('❌ Paystack fetch error:', error.response?.data || error.message);
        throw new Error(`Failed to fetch Paystack transactions: ${error.message}`);
      }
    }

    console.log(`✅ Total Paystack transactions fetched: ${transactions.length}`);
    return transactions;
  }

  /**
   * Reconcile Paystack payments for a contest
   */
  static async reconcilePaystack(contestId, from, to) {
    console.log(`\n🔄 Starting Paystack reconciliation for contest: ${contestId}`);

    // 1. Get all DB payments for this contest that used Paystack
    const dbPayments = await prisma.payment.findMany({
      where: {
        contestId,
        method: PAYMENT_METHODS.PAYSTACK,
      },
      include: {
        vote: {
          include: {
            contestant: { select: { id: true, name: true } },
          },
        },
      },
    });

    console.log(`  DB Paystack payments: ${dbPayments.length}`);

    // 2. Fetch Paystack's records
    const paystackTxns = await fetchPaystackTransactions(from, to);

    // Build a map of reference -> paystack transaction
    const paystackMap = new Map(
      paystackTxns.map(t => [t.reference, t])
    );

    // Build a map of reference -> db payment
    const dbMap = new Map(dbPayments.map(p => [p.reference, p]));

    const results = {
      matched:          [],  // DB completed + Paystack success ✅
      fixedInDB:        [],  // Paystack success but DB was PENDING → auto-completed ✅
      ghostInDB:        [],  // DB completed but NOT on Paystack 🚨
      failedOnPaystack: [],  // DB pending + Paystack shows failed/abandoned ⚠️
      skipped:          [],  // DB pending, Paystack has no record (USSD or other)
    };

    // 3. Check every DB payment against Paystack
    for (const [ref, dbPayment] of dbMap) {
      const psTxn = paystackMap.get(ref);

      if (dbPayment.status === PAYMENT_STATUS.COMPLETED) {
        if (psTxn) {
          // Both sides agree — all good
          results.matched.push({
            reference: ref,
            amount:    dbPayment.amount,
            contestant: dbPayment.vote?.contestant?.name,
          });
        } else {
          // DB says completed but Paystack has no success record — ghost vote
          results.ghostInDB.push({
            reference:   ref,
            amount:      dbPayment.amount,
            contestant:  dbPayment.vote?.contestant?.name,
            paymentId:   dbPayment.id,
            voteId:      dbPayment.voteId,
            createdAt:   dbPayment.createdAt,
          });
        }
      } else if (dbPayment.status === PAYMENT_STATUS.PENDING) {
        if (psTxn) {
          // Paystack shows success but our DB is still PENDING — auto-fix
          try {
            console.log(`  🔧 Auto-completing: ${ref}`);
            await PaymentService.verifyPaystackPayment(ref);
            results.fixedInDB.push({
              reference:  ref,
              amount:     dbPayment.amount,
              contestant: dbPayment.vote?.contestant?.name,
              voteCount:  dbPayment.vote?.voteCount,
            });
          } catch (err) {
            console.error(`  ❌ Failed to auto-complete ${ref}:`, err.message);
            results.skipped.push({ reference: ref, reason: err.message });
          }
        } else {
          // No Paystack record at all — ignore (may be USSD/MoMo)
          results.skipped.push({
            reference: ref,
            reason:    'No Paystack record found — may be USSD payment',
          });
        }
      }
    }

    // 4. Check Paystack transactions that have NO DB record at all
    for (const [ref, psTxn] of paystackMap) {
      if (!dbMap.has(ref)) {
        results.ghostInDB.push({
          reference:  ref,
          amount:     psTxn.amount / 100,  // convert kobo → GHS
          note:       'Paystack success record exists but NO DB payment record found',
          paystackData: {
            id:         psTxn.id,
            email:      psTxn.customer?.email,
            paidAt:     psTxn.paid_at,
            channel:    psTxn.channel,
          },
        });
      }
    }

    return results;
  }

  // ─── AppsNmobile ──────────────────────────────────────────────────────────

  /**
   * Reconcile AppsNmobile (USSD) payments for a contest
   * Can only check one reference at a time — loops through all pending USSD payments
   */
  static async reconcileAppsNmobile(contestId) {
    console.log(`\n🔄 Starting AppsNmobile reconciliation for contest: ${contestId}`);

    // Get all PENDING USSD payments for this contest
    const pendingUSSD = await prisma.payment.findMany({
      where: {
        contestId,
        method: { in: [PAYMENT_METHODS.USSD, PAYMENT_METHODS.APPSNMOBILE] },
        status: PAYMENT_STATUS.PENDING,
      },
      include: {
        vote: {
          include: {
            contestant: { select: { id: true, name: true } },
          },
        },
      },
    });

    console.log(`  Pending USSD payments to check: ${pendingUSSD.length}`);

    const results = {
      fixedInDB: [],  // AppsNmobile confirms paid → auto-completed
      stillPending: [],  // AppsNmobile says still pending
      failed: [],        // AppsNmobile says failed/cancelled
      errors: [],        // Could not check
    };

    // Check each one — AppsNmobile only supports single-reference queries
    for (const payment of pendingUSSD) {
      try {
        console.log(`  🔍 Checking: ${payment.reference}`);

        const statusResult = await AppsNmobileService.checkTransactionStatus(payment.reference);
        const isSuccess    = statusResult.status?.startsWith('000');
        const isFailed     = statusResult.status?.startsWith('999') ||
                             statusResult.status?.startsWith('100') ||
                             statusResult.status?.startsWith('505');

        if (isSuccess) {
          // Payment confirmed — complete it
          try {
            await PaymentService.completeUSSDPayment(payment.reference, statusResult.data);
            results.fixedInDB.push({
              reference:  payment.reference,
              amount:     payment.amount,
              contestant: payment.vote?.contestant?.name,
              voteCount:  payment.vote?.voteCount,
              network:    payment.metadata?.network,
            });
            console.log(`  ✅ Auto-completed: ${payment.reference}`);
          } catch (completeErr) {
            results.errors.push({
              reference: payment.reference,
              reason:    `Status confirmed but completion failed: ${completeErr.message}`,
            });
          }
        } else if (isFailed) {
          results.failed.push({
            reference:  payment.reference,
            amount:     payment.amount,
            contestant: payment.vote?.contestant?.name,
            status:     statusResult.status,
          });
        } else {
          results.stillPending.push({
            reference:  payment.reference,
            amount:     payment.amount,
            contestant: payment.vote?.contestant?.name,
            status:     statusResult.status,
          });
        }

        // Small delay between API calls to avoid rate limiting
        await new Promise(r => setTimeout(r, 300));

      } catch (err) {
        console.error(`  ❌ Error checking ${payment.reference}:`, err.message);
        results.errors.push({
          reference: payment.reference,
          reason:    err.message,
        });
      }
    }

    return results;
  }

  // ─── Full reconciliation ──────────────────────────────────────────────────

  /**
   * Run full reconciliation for a contest
   * Covers both Paystack and AppsNmobile
   */
  static async runFullReconciliation(contestId, userId, userRole, options = {}) {
    const { USER_ROLES } = require('../config/constants');

    // Access check
    if (userRole !== USER_ROLES.SUPER_ADMIN) {
      const contest = await prisma.contest.findFirst({
        where: { id: contestId, userId },
      });
      if (!contest) throw new Error('Contest not found or you do not have access');
    }

    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      select: { id: true, title: true, startDate: true, endDate: true, votePrice: true },
    });
    if (!contest) throw new Error('Contest not found');

    // Date range — default to contest start → now
    const from = options.from
      ? new Date(options.from).toISOString()
      : contest.startDate.toISOString();
    const to = options.to
      ? new Date(options.to).toISOString()
      : new Date().toISOString();

    console.log(`\n🚀 Full reconciliation started for: ${contest.title}`);
    console.log(`   Range: ${from} → ${to}`);

    const startTime = Date.now();

    // Run both reconciliations
    const [paystackResults, appsNmobileResults] = await Promise.allSettled([
      this.reconcilePaystack(contestId, from, to),
      this.reconcileAppsNmobile(contestId),
    ]);

    const ps  = paystackResults.status  === 'fulfilled' ? paystackResults.value  : null;
    const anm = appsNmobileResults.status === 'fulfilled' ? appsNmobileResults.value : null;

    const psError  = paystackResults.status  === 'rejected' ? paystackResults.reason?.message  : null;
    const anmError = appsNmobileResults.status === 'rejected' ? appsNmobileResults.reason?.message : null;

    // Calculate totals
    const totalFixed =
      (ps?.fixedInDB?.length  || 0) +
      (anm?.fixedInDB?.length || 0);

    const totalGhosts  = ps?.ghostInDB?.length || 0;
    const totalRevenue =
      [...(ps?.fixedInDB  || []), ...(anm?.fixedInDB || [])]
        .reduce((sum, p) => sum + (p.amount || 0), 0);

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);

    console.log(`\n✅ Reconciliation complete in ${duration}s`);
    console.log(`   Fixed: ${totalFixed} | Ghosts: ${totalGhosts} | Revenue recovered: GHS ${totalRevenue}`);

    return {
      contest: {
        id:       contest.id,
        title:    contest.title,
        votePrice: contest.votePrice,
      },
      rangeChecked: { from, to },
      duration:     `${duration}s`,
      summary: {
        totalFixed,
        totalGhosts,
        revenueRecovered: totalRevenue,
        paystackChecked:  !psError,
        appsNmobileChecked: !anmError,
      },
      paystack: psError
        ? { error: psError }
        : {
            matched:          ps.matched,
            fixedInDB:        ps.fixedInDB,
            ghostInDB:        ps.ghostInDB,
            failedOnPaystack: ps.failedOnPaystack,
            skipped:          ps.skipped,
            counts: {
              matched:   ps.matched.length,
              fixed:     ps.fixedInDB.length,
              ghosts:    ps.ghostInDB.length,
              failed:    ps.failedOnPaystack.length,
              skipped:   ps.skipped.length,
            },
          },
      appsNmobile: anmError
        ? { error: anmError }
        : {
            fixedInDB:    anm.fixedInDB,
            stillPending: anm.stillPending,
            failed:       anm.failed,
            errors:       anm.errors,
            counts: {
              fixed:        anm.fixedInDB.length,
              stillPending: anm.stillPending.length,
              failed:       anm.failed.length,
              errors:       anm.errors.length,
            },
          },
    };
  }

  // ─── Reconciliation history ───────────────────────────────────────────────

  /**
   * Save reconciliation run to DB for history tracking
   */
  static async saveReconciliationLog(contestId, userId, results) {
    return await prisma.reconciliationLog.create({
      data: {
        contestId,
        runBy:            userId,
        rangeFrom:        new Date(results.rangeChecked.from),
        rangeTo:          new Date(results.rangeChecked.to),
        totalFixed:       results.summary.totalFixed,
        totalGhosts:      results.summary.totalGhosts,
        revenueRecovered: results.summary.revenueRecovered,
        fullReport:       results,
      },
    });
  }
}

module.exports = ReconciliationService;