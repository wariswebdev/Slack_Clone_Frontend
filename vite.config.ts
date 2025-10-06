import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: parseInt(process.env.VITE_FRONTEND_PORT || '5173'),
    allowedHosts: process.env.NODE_ENV === 'development' ? 
      (process.env.VITE_ALLOWED_HOSTS?.split(',') || [
        "localhost",
        "127.0.0.1",
        ".ngrok.io",
        ".ngrok-free.app"
      ]) : [],
    // Proxy API calls to backend using environment variables
    proxy: {
      '/api': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/ws': {
        target: process.env.VITE_WEBSOCKET_URL || 'ws://localhost:8000',
        ws: true,
        changeOrigin: true,
        secure: false
      }
    }
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Ensure static assets are properly copied during build
  build: {
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          // Keep favicon and manifest files in root
          if (assetInfo.name && (assetInfo.name.includes('favicon') || assetInfo.name.includes('manifest'))) {
            return '[name][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
        // Add hash to chunk files for better cache busting
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js'
      }
    }
  },
  // Ensure public folder contents are copied to dist
  publicDir: 'public'
}));
