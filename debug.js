const prisma = require('./config/database');

async function debug() {
  try {
    // 1. Check the specific contest
    const contest = await prisma.$queryRaw`
      SELECT id, title, userId, status FROM contests 
      WHERE id = 'a97168c5-f40e-4c32-b3ac-06ea861d7d7d'
    `;
    console.log('1. Contest:', JSON.stringify(contest, null, 2));

    // 2. Check all users with relevant emails
    const users = await prisma.$queryRaw`
      SELECT id, email, role FROM users 
      WHERE email LIKE '%gideon%' 
         OR email LIKE '%baah%' 
         OR email LIKE '%annor%'
    `;
    console.log('2. Users:', JSON.stringify(users, null, 2));

    // 3. Check all contests and who owns them
    const allContests = await prisma.$queryRaw`
      SELECT id, title, userId, status FROM contests
    `;
    console.log('3. All Contests:', JSON.stringify(allContests, null, 2));

    // 4. Check if manual_vote_logs table exists
    const tables = await prisma.$queryRaw`
      SHOW TABLES LIKE '%manual%'
    `;
    console.log('4. Manual tables:', JSON.stringify(tables, null, 2));

    // 5. Check all hosts and who owns them
    const hosts = await prisma.$queryRaw`
      SELECT id, name, userId FROM hosts
    `;
    console.log('5. All Hosts:', JSON.stringify(hosts, null, 2));

  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await prisma.$disconnect();
    process.exit();
  }
}

debug();