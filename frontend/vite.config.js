import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')

    return {
        plugins: [react()],

        // Resolve @ alias (same as CRA convention used in existing components)
        resolve: {
            alias: {
                '@': path.resolve(__dirname, 'src'),
            },
        },

        // Dev server — proxy /api/* to Laravel backend
        server: {
            port: 3000,
            proxy: {
                '/api': {
                    target: 'http://localhost:8000',
                    changeOrigin: true,
                    secure: false,
                },
            },
        },

        // Build output goes to web/public/build (served by Laravel)
        build: {
            outDir: '../web/public/build',
            emptyOutDir: true,
            rollupOptions: {
                output: {
                    manualChunks: {
                        vendor: ['react', 'react-dom', 'react-router-dom'],
                        shopify: ['@shopify/polaris', '@shopify/app-bridge-react'],
                    },
                },
            },
        },

        // Expose env vars with VITE_ prefix to the frontend
        define: {
            'process.env.REACT_APP_API_URL': JSON.stringify(env.VITE_API_URL || 'http://localhost:8000/api'),
            'process.env.REACT_APP_SHOPIFY_API_KEY': JSON.stringify(env.VITE_SHOPIFY_API_KEY || ''),
        },
    }
})
