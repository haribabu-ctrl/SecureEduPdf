module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'controllers/**/*.js',
    'services/**/*.js',
    'utils/**/*.js',
    '!node_modules/**',
  ],
  testMatch: ['**/__tests__/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/', '__tests__/setup.js'],
  verbose: true,
  forceExit: true,
  clearMocks: true,
  setupFiles: ['./__tests__/env.setup.js'],
};
