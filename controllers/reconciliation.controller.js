// ============================================================
// controllers/reconciliation.controller.js
// ============================================================
const ReconciliationService = require('../services/reconciliation.service');
const ApiResponse = require('../utils/response.util');

class ReconciliationController {

  /**
   * Run full reconciliation for a contest
   * POST /api/payments/reconcile/:contestId
   * Body: { from?, to? }  — optional date range override
   */
  static async runReconciliation(req, res, next) {
    try {
      const results = await ReconciliationService.runFullReconciliation(
        req.params.contestId,
        req.user.id,
        req.user.role,
        {
          from: req.body.from || null,
          to:   req.body.to   || null,
        }
      );

      return ApiResponse.success(res, 200, 'Reconciliation completed', results);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Preview only — dry run, does NOT auto-complete anything
   * POST /api/payments/reconcile/:contestId/preview
   */
  static async previewReconciliation(req, res, next) {
    try {
      // We just return the DB-side summary without calling Paystack/AppsNmobile
      const { contestId } = req.params;
      const { USER_ROLES, PAYMENT_STATUS, PAYMENT_METHODS } = require('../config/constants');
      const prisma = require('../config/database');

      if (req.user.role !== USER_ROLES.SUPER_ADMIN) {
        const contest = await prisma.contest.findFirst({
          where: { id: contestId, userId: req.user.id },
        });
        if (!contest) throw new Error('Contest not found or you do not have access');
      }

      const [pending, completed, manualVotes] = await Promise.all([
        prisma.payment.count({ where: { contestId, status: PAYMENT_STATUS.PENDING } }),
        prisma.payment.count({ where: { contestId, status: PAYMENT_STATUS.COMPLETED } }),
        prisma.vote.aggregate({
          where: { contestId, isManual: true, status: 'COMPLETED' },
          _sum: { voteCount: true },
          _count: true,
        }),
      ]);

      const paystackPending    = await prisma.payment.count({
        where: { contestId, status: PAYMENT_STATUS.PENDING, method: PAYMENT_METHODS.PAYSTACK },
      });
      const appsNmobilePending = await prisma.payment.count({
        where: {
          contestId,
          status: PAYMENT_STATUS.PENDING,
          method: { in: [PAYMENT_METHODS.USSD, PAYMENT_METHODS.APPSNMOBILE] },
        },
      });

      return ApiResponse.success(res, 200, 'Reconciliation preview', {
        pendingPayments: {
          total:       pending,
          paystack:    paystackPending,
          appsNmobile: appsNmobilePending,
        },
        completedPayments: completed,
        manualVotes: {
          totalVotes:       manualVotes._sum.voteCount || 0,
          totalTransactions: manualVotes._count,
        },
        note: 'Run POST /reconcile/:contestId to auto-fix pending payments',
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ReconciliationController;


// ============================================================
// ROUTES — add to your existing payment.routes.js
// ============================================================
//
// At top of payment.routes.js add:
//   const ReconciliationController = require('../controllers/reconciliation.controller');
//
// Then inside the protected section add:
//
// /**
//  * @route   GET  /api/payments/reconcile/:contestId/preview
//  * @desc    Preview what reconciliation will fix (no changes made)
//  * @access  Company Admin / Super Admin
//  */
// router.get(
//   '/reconcile/:contestId/preview',
//   ReconciliationController.previewReconciliation
// );
//
// /**
//  * @route   POST /api/payments/reconcile/:contestId
//  * @desc    Run full reconciliation — auto-completes legitimate paid-but-pending payments
//  * @access  Company Admin / Super Admin
//  */
// router.post(
//   '/reconcile/:contestId',
//   ReconciliationController.runReconciliation
// );