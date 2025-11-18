import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      },
      output: {
        manualChunks: {
          vendor: ['canvas-confetti']
        }
      }
    },
    // Security: Minify and tree-shake
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true
      }
    }
  },
  server: {
    port: 3000,
    strictPort: false,
    open: true,
    cors: true
  },
  preview: {
    port: 8080,
    strictPort: false,
    open: true
  },
  // Environment variable prefix
  envPrefix: 'VITE_'
});
