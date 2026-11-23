// Nest 12 packages are ESM-only, so Jest runs in ESM mode (see the `test` script's
// --experimental-vm-modules flag). Relative `.js` import specifiers map back to the `.ts` sources.
export default {
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testRegex: '.*\\.(spec|e2e-spec)\\.ts$',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: 'tsconfig.json' }],
  },
  setupFiles: ['<rootDir>/test/setup-env.ts'],
  // Integration tests hit a real (remote) Postgres; allow for connection and round-trip latency.
  testTimeout: 30_000,
};
