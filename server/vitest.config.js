// Test runner config (Vitest + Supertest). Each test file gets its own in-memory SQLite database.
const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.js'],
    fileParallelism: false,
    passWithNoTests: true, // tests folder arrives later (Fatima's step)
    testTimeout: 30000,
  },
});
