import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.config.js',
        '**/index.html.backup'
      ]
    },
    include: ['src/tests/**/*.test.js'],
    setupFiles: ['src/tests/setup.js']
  }
});
