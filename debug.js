const prisma = require('./config/database');

async function fixOwnership() {
  try {
    console.log('🔧 Starting targeted ownership fix...');

    const correctUserId = '56378c8d-ec68-4b6f-8410-2df83ac6d8f5'; // annorbaahgideon@gmail.com
    const ahassContestId = 'a97168c5-f40e-4c32-b3ac-06ea861d7d7d'; // AHASS EMINENCE AWARDS 2026

    // ── Step 1: Preview before changing anything ──────────────────────
    console.log('\n📋 BEFORE:');

    const contest = await prisma.contest.findUnique({
      where: { id: ahassContestId },
      select: { id: true, title: true, userId: true },
    });
    console.log('Contest:', JSON.stringify(contest, null, 2));

    const categories = await prisma.category.findMany({
      where: { contestId: ahassContestId },
      select: { id: true, name: true, userId: true },
    });
    console.log(`Categories (${categories.length}):`, JSON.stringify(categories, null, 2));

    const contestants = await prisma.contestant.findMany({
      where: { category: { contestId: ahassContestId } },
      select: { id: true, name: true, userId: true },
    });
    console.log(`Contestants (${contestants.length}):`, JSON.stringify(contestants, null, 2));

    // ── Step 2: Fix the contest ───────────────────────────────────────
    await prisma.contest.update({
      where: { id: ahassContestId },
      data:  { userId: correctUserId },
    });
    console.log('\n✅ Contest ownership updated');

    // ── Step 3: Fix categories belonging to this contest ─────────────
    const categoryIds = categories.map(c => c.id);
    if (categoryIds.length > 0) {
      const fixedCats = await prisma.category.updateMany({
        where: { id: { in: categoryIds } },
        data:  { userId: correctUserId },
      });
      console.log(`✅ Fixed ${fixedCats.count} categories`);
    }

    // ── Step 4: Fix contestants belonging to this contest ─────────────
    const contestantIds = contestants.map(c => c.id);
    if (contestantIds.length > 0) {
      const fixedContestants = await prisma.contestant.updateMany({
        where: { id: { in: contestantIds } },
        data:  { userId: correctUserId },
      });
      console.log(`✅ Fixed ${fixedContestants.count} contestants`);
    }

    // ── Step 5: Verify ────────────────────────────────────────────────
    console.log('\n📋 AFTER — Contests now owned by annorbaahgideon@gmail.com:');
    const verified = await prisma.contest.findMany({
      where: { userId: correctUserId },
      select: { id: true, title: true },
    });
    console.log(JSON.stringify(verified, null, 2));

    console.log('\n🎉 Done! annorbaahgideon@gmail.com now owns the AHASS contest.');

  } catch (e) {
    console.error('❌ Error:', e.message);
  } finally {
    await prisma.$disconnect();
    process.exit();
  }
}

fixOwnership();