import nextJest from 'next/jest.js';

// next/jest wires the SWC transform, CSS/image stubs and the Next.js config.
const createJestConfig = nextJest({ dir: './' });

export default createJestConfig({
  testEnvironment: 'jsdom',
  // Tests that type into every field of a long form need more than 5 s on a busy machine.
  testTimeout: 20_000,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // e2e/ belongs to Playwright.
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '/e2e/'],
});
