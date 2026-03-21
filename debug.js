const prisma = require('./config/database');

async function fixWrongContests() {
  try {
    console.log('🔍 Finding real owners of the 3 wrong contests...\n');

    // The 3 contests that should NOT belong to annorbaahgideon
    const wrongContestIds = [
      '4624dcfb-5f23-414a-981d-0179dd79743a', // Oti Region RNMA prestigious Award 2026
      '5144c6a8-0b9c-4b01-8904-797e1b989d6e', // HIGH SCHOOL MUSIC AWARDS
      'bd627406-f40a-4cc7-8953-d9e6dfed703c', // MR CULTURE GHANA
    ];

    // Find the hosts for each of these contests
    // The host's userId is the real owner
    for (const contestId of wrongContestIds) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
        include: {
          host: {
            select: { id: true, name: true, userId: true },
          },
        },
      });

      console.log(`Contest: "${contest.title}"`);
      console.log(`  Current userId: ${contest.userId}`);
      console.log(`  Host: ${contest.host?.name}`);
      console.log(`  Host's real owner (userId): ${contest.host?.userId}`);
      console.log(`  Match: ${contest.userId === contest.host?.userId ? '✅ Already correct' : '❌ MISMATCH - needs fix'}`);
      console.log('');
    }

    // Now fix them — reassign each contest to its host's real owner
    console.log('🔧 Fixing ownership...\n');

    for (const contestId of wrongContestIds) {
      const contest = await prisma.contest.findUnique({
        where: { id: contestId },
        include: {
          host: { select: { userId: true, name: true } },
          categories: {
            select: { id: true },
            include: { contestants: { select: { id: true } } },
          },
        },
      });

      const realOwnerId = contest.host?.userId;
      if (!realOwnerId) {
        console.log(`⚠️  Skipping "${contest.title}" — no host found`);
        continue;
      }

      if (contest.userId === realOwnerId) {
        console.log(`✅ "${contest.title}" already correct — skipping`);
        continue;
      }

      // Fix contest
      await prisma.contest.update({
        where: { id: contestId },
        data:  { userId: realOwnerId },
      });

      // Fix categories
      const categoryIds = contest.categories.map(c => c.id);
      if (categoryIds.length > 0) {
        await prisma.category.updateMany({
          where: { id: { in: categoryIds } },
          data:  { userId: realOwnerId },
        });
      }

      // Fix contestants
      const contestantIds = contest.categories.flatMap(c =>
        c.contestants.map(ct => ct.id)
      );
      if (contestantIds.length > 0) {
        await prisma.contestant.updateMany({
          where: { id: { in: contestantIds } },
          data:  { userId: realOwnerId },
        });
      }

      console.log(`✅ Fixed "${contest.title}" → reassigned to host owner ${realOwnerId}`);
    }

    // Final verification
    console.log('\n📋 FINAL — Contests now owned by annorbaahgideon@gmail.com (56378c8d):');
    const remaining = await prisma.contest.findMany({
      where: { userId: '56378c8d-ec68-4b6f-8410-2df83ac6d8f5' },
      select: { id: true, title: true },
    });
    console.log(JSON.stringify(remaining, null, 2));
    console.log(`\n✅ Should now show only 1 contest (AHASS)`);

  } catch (e) {
    console.error('❌ Error:', e.message);
    console.error(e.stack);
  } finally {
    await prisma.$disconnect();
    process.exit();
  }
}

fixWrongContests();