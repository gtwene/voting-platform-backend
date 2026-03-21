const prisma = require('./config/database');

async function fixWrongContests() {
  try {
    console.log('🔧 Fixing wrong contest owners...\n');

    const fixes = [
      {
        contestId: '4624dcfb-5f23-414a-981d-0179dd79743a',
        title:     'Oti Region RNMA prestigious Award 2026',
        realOwner: '04151377-e295-4570-b8d0-9996f172faf1',
      },
      {
        contestId: '5144c6a8-0b9c-4b01-8904-797e1b989d6e',
        title:     'HIGH SCHOOL MUSIC AWARDS',
        realOwner: 'fa869cad-d1c9-425f-a24c-10bfbd93c499',
      },
      {
        contestId: 'bd627406-f40a-4cc7-8953-d9e6dfed703c',
        title:     'MR CULTURE GHANA',
        realOwner: 'cc86dad6-8361-4e96-b5f7-37d78ee3ecd0',
      },
    ];

    for (const fix of fixes) {
      console.log(`Processing: "${fix.title}"`);

      // 1. Fix contest
      await prisma.contest.update({
        where: { id: fix.contestId },
        data:  { userId: fix.realOwner },
      });
      console.log(`  ✅ Contest reassigned`);

      // 2. Get categories for this contest
      const categories = await prisma.category.findMany({
        where: { contestId: fix.contestId },
        select: { id: true },
      });
      const categoryIds = categories.map(c => c.id);

      if (categoryIds.length > 0) {
        await prisma.category.updateMany({
          where: { id: { in: categoryIds } },
          data:  { userId: fix.realOwner },
        });
        console.log(`  ✅ ${categoryIds.length} categories reassigned`);
      }

      // 3. Get contestants for these categories
      if (categoryIds.length > 0) {
        const contestants = await prisma.contestant.findMany({
          where: { categoryId: { in: categoryIds } },
          select: { id: true },
        });
        const contestantIds = contestants.map(c => c.id);

        if (contestantIds.length > 0) {
          await prisma.contestant.updateMany({
            where: { id: { in: contestantIds } },
            data:  { userId: fix.realOwner },
          });
          console.log(`  ✅ ${contestantIds.length} contestants reassigned`);
        }
      }

      console.log('');
    }

    // Final verification
    console.log('📋 FINAL — Contests now owned by annorbaahgideon@gmail.com:');
    const remaining = await prisma.contest.findMany({
      where: { userId: '56378c8d-ec68-4b6f-8410-2df83ac6d8f5' },
      select: { id: true, title: true },
    });
    console.log(JSON.stringify(remaining, null, 2));

    if (remaining.length === 1) {
      console.log('\n🎉 Perfect! Only 1 contest remains — AHASS EMINENCE AWARDS 2026');
    } else {
      console.log(`\n⚠️  ${remaining.length} contests remain — check above`);
    }

  } catch (e) {
    console.error('❌ Error:', e.message);
  } finally {
    await prisma.$disconnect();
    process.exit();
  }
}

fixWrongContests();