import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  base: './',  // Use relative paths instead of absolute paths
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  logLevel: 'warn',
  build: {
    outDir: '../../dist/client',
    emptyOutDir: true,
    sourcemap: false,  // Disable source maps in production (saves 5.5 MB)
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        splash: 'splash.html',
        game: 'game.html',
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name]-[hash].js',  // Add hash for cache busting
        assetFileNames: '[name][extname]',
        sourcemapFileNames: '[name].js.map',
        // Manual chunk splitting for vendors
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['@radix-ui/react-toast', '@radix-ui/react-tooltip'],
        },
      },
    },
    // Minification settings
    minify: 'esbuild',
    target: 'es2020',
  },
});
