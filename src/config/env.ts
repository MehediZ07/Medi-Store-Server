import 'dotenv/config';

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  return value;
}

const list = (value: string | undefined) =>
  (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 3000,
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl: required('DATABASE_URL', process.env.DATABASE_URL),
  // The name BETTER_AUTH_SECRET is kept for deployments that already use it.
  jwtSecret: required('JWT_SECRET', process.env.JWT_SECRET ?? process.env.BETTER_AUTH_SECRET),
  // Websites that may call the API from a browser, separated by commas.
  origins: list(process.env.APP_URL ?? 'http://localhost:4000'),
  // Public demo accounts that may look at everything but change nothing.
  readOnlyAccounts: list(process.env.DEMO_READONLY_EMAILS).map((email) => email.toLowerCase()),
};
