// UI tests only (tests/ui). The node:test files in tests/ run with `npm run verify`.

// Ahead of UTC, so mixing local dates with UTC shows up as an off-by-one day. Workers inherit it.
process.env.TZ = 'Pacific/Auckland';

/** @type {import('jest').Config} */
module.exports = {
    preset: 'jest-expo',
    roots: ['<rootDir>/tests/ui'],
    testMatch: ['**/*.test.[jt]s?(x)'],
    transform: {
        // Before the preset's asset transform, so it wins for the flag SVGs.
        '^.+\\.svg$': '<rootDir>/jest/svg-transform.js',
    },
    setupFilesAfterEnv: ['<rootDir>/jest/setup.ts'],
    verbose: true,
    // A cold cache (fresh clone) compiles React Native during the first tests: up to ~23 s measured.
    testTimeout: 60000,
    // Today is 15 June 2025, noon.
    fakeTimers: {
        enableGlobally: true,
        now: new Date(2025, 5, 15, 12, 0, 0).getTime(),
    },
};
