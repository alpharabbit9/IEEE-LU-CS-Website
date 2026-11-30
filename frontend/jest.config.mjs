import nextJest from 'next/jest.js';

// next/jest wires the SWC transform, CSS/image stubs and the Next.js config.
const createJestConfig = nextJest({ dir: './' });

export default createJestConfig({
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // e2e/ belongs to Playwright.
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '/e2e/'],
});
