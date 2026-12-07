/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/tests/**/*.test.[jt]s?(x)"],
  moduleNameMapper: {
    "^expo-sqlite$": "<rootDir>/tests/mocks/expo-sqlite.tsx",
  },
  clearMocks: true,
  maxWorkers: 2,
  collectCoverageFrom: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}", "!**/*.d.ts"],
  coverageDirectory: "coverage",
};
