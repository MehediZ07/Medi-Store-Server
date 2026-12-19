// Creates a private administrator, or sets a new password for one:
//   npm run admin -- you@example.com "Your Name"
// The password is read from the ADMIN_PASSWORD variable, never from the command.
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { prisma } from '../lib/prisma';

async function main() {
  const [email, name = 'Administrator'] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    throw new Error('Give an e-mail address, and a password of at least 10 characters in ADMIN_PASSWORD.');
  }
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { role: 'ADMIN', status: 'ACTIVE' },
    create: { id: randomUUID(), email: email.toLowerCase(), name, role: 'ADMIN' },
  });
  const account = await prisma.account.findFirst({ where: { userId: user.id, providerId: 'credential' } });
  if (account) await prisma.account.update({ where: { id: account.id }, data: { password: hash } });
  else await prisma.account.create({ data: { userId: user.id, accountId: user.id, providerId: 'credential', password: hash } });
  console.log(`${user.email} is an administrator.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
