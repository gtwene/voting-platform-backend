const prisma = require('./config/database');

async function check() {
  const contestId = '06033306-9f79-45b1-a89e-e18904c2d76c';

  // 1. Sum of voteCount on completed votes
  const completedVotesSum = await prisma.vote.aggregate({
    where: { contestId, status: 'COMPLETED' },
    _sum: { voteCount: true },
    _count: true,
  });
  console.log('\n=== COMPLETED VOTES (voteCount sum) ===');
  console.log('Count of vote records:', completedVotesSum._count);
  console.log('Sum of voteCount:', completedVotesSum._sum.voteCount);

  // 2. Sum of amounts on completed payments
  const completedPaymentsSum = await prisma.payment.aggregate({
    where: { contestId, status: 'COMPLETED' },
    _sum: { amount: true },
    _count: true,
  });
  console.log('\n=== COMPLETED PAYMENTS ===');
  console.log('Count of payment records:', completedPaymentsSum._count);
  console.log('Sum of amounts:', completedPaymentsSum._sum.amount);

  // 3. Find completed payments whose linked vote is NOT completed
  const paymentsWithPendingVote = await prisma.payment.findMany({
    where: {
      contestId,
      status: 'COMPLETED',
      vote: { status: { not: 'COMPLETED' } },
    },
    select: {
      id: true,
      amount: true,
      method: true,
      reference: true,
      vote: { select: { id: true, voteCount: true, status: true } },
    },
  });
  console.log('\n=== COMPLETED PAYMENTS WITH NON-COMPLETED VOTE ===');
  console.log('Count:', paymentsWithPendingVote.length);
  console.log('Total amount lost:', paymentsWithPendingVote.reduce((s, p) => s + p.amount, 0));
  console.log('Sample (first 5):', JSON.stringify(paymentsWithPendingVote.slice(0, 5), null, 2));

  // 4. Current contestant vote counts vs what votes say
  const contestants = await prisma.contestant.findMany({
    where: { category: { contestId } },
    select: {
      id: true,
      name: true,
      voteCount: true,
      category: { select: { name: true } },
    },
    orderBy: { voteCount: 'desc' },
  });

  console.log('\n=== CONTESTANT voteCount (from contestant table) ===');
  contestants.forEach(c => {
    console.log(`  ${c.name} (${c.category.name}): ${c.voteCount}`);
  });

  const totalContestantVotes = contestants.reduce((s, c) => s + c.voteCount, 0);
  console.log('Total from contestant table:', totalContestantVotes);

  // 5. What vote table says per contestant
  const votesByContestant = await prisma.vote.groupBy({
    by: ['contestantId'],
    where: { contestId, status: 'COMPLETED' },
    _sum: { voteCount: true },
  });
  const totalFromVoteTable = votesByContestant.reduce((s, v) => s + (v._sum.voteCount || 0), 0);
  console.log('\n=== TOTAL FROM VOTE TABLE (completed) ===');
  console.log('Total:', totalFromVoteTable);

  console.log('\n=== DISCREPANCY SUMMARY ===');
  console.log('contestant.voteCount total:', totalContestantVotes);
  console.log('vote table completed sum:', completedVotesSum._sum.voteCount);
  console.log('payment completed amount:', completedPaymentsSum._sum.amount);
  console.log('Diff (contestant vs votes):', totalContestantVotes - (completedVotesSum._sum.voteCount || 0));
  console.log('Diff (votes vs payments):', (completedVotesSum._sum.voteCount || 0) - completedPaymentsSum._sum.amount);

  await prisma.$disconnect();
}

check().catch(console.error);