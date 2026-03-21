const prisma = require('./config/database');

async function fixOwnership() {
  try {
    console.log('🔧 Starting ownership fix...');

    // The correct owner of AHASS host
    const correctUserId = '56378c8d-ec68-4b6f-8410-2df83ac6d8f5'; // annorbaahgideon@gmail.com
    const wrongUserId   = 'fb8abf7f-6d29-4d7a-92ef-0c0a8fefb576'; // unknown user who created the contests

    // 1. Show what we are about to fix
    const contests = await prisma.contest.findMany({
      where: { userId: wrongUserId },
      select: { id: true, title: true, userId: true },
    });
    console.log('📋 Contests to reassign:', JSON.stringify(contests, null, 2));

    // 2. Fix contests
    const fixedContests = await prisma.contest.updateMany({
      where: { userId: wrongUserId },
      data:  { userId: correctUserId },
    });
    console.log(`✅ Fixed ${fixedContests.count} contests`);

    // 3. Fix categories
    const fixedCategories = await prisma.category.updateMany({
      where: { userId: wrongUserId },
      data:  { userId: correctUserId },
    });
    console.log(`✅ Fixed ${fixedCategories.count} categories`);

    // 4. Fix contestants
    const fixedContestants = await prisma.contestant.updateMany({
      where: { userId: wrongUserId },
      data:  { userId: correctUserId },
    });
    console.log(`✅ Fixed ${fixedContestants.count} contestants`);

    // 5. Verify — show contests now owned by correct user
    const verified = await prisma.contest.findMany({
      where: { userId: correctUserId },
      select: { id: true, title: true },
    });
    console.log('✅ Contests now owned by annorbaahgideon@gmail.com:');
    console.log(JSON.stringify(verified, null, 2));

    console.log('🎉 Done!');

  } catch (e) {
    console.error('❌ Error:', e.message);
  } finally {
    await prisma.$disconnect();
    process.exit();
  }
}

fixOwnership();