import { defineConfig } from 'prisma/config';

// Prisma 7 no longer reads .env on its own. Node loads it natively; a missing file is fine
// (CI and hosts inject real environment variables).
try {
  process.loadEnvFile();
} catch {
  // no .env file
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL },
});
