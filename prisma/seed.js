const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('SuperSecure123!', 10);
  
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@nfa.com' }, //nana@gmail.com
    update: {},
    create: {
      email: 'superadmin@nfa.com',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '+233550724745',
      role: 'SUPER_ADMIN',
      isVerified: true,
      isApproved: true,
      approvalStatus: 'APPROVED',
      approvedAt: new Date(),
    },
  });

  console.log('Super Admin created:', superAdmin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });




//   INSERT INTO users (id, email, password, firstName, lastName, role, isVerified, isApproved, approvalStatus, createdAt, updatedAt)
// VALUES (
//   UUID(),
//   'admin@nfa.com',
//   '$2a$10$YourHashedPasswordHere',  -- Use bcrypt to hash 'Admin123'
//   'Super',
//   'Admin',
//   'SUPER_ADMIN',
//   true,
//   true,
//   'APPROVED',
//   NOW(),
//   NOW()
// );