import app from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function start() {
  await prisma.$connect();
  const server = app.listen(env.port, () => console.log(`MediStore API: http://localhost:${env.port}`));

  const stop = () => server.close(() => prisma.$disconnect().finally(() => process.exit(0)));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start().catch((error) => {
  console.error('The API could not start:', error);
  process.exit(1);
});
