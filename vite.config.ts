import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const STATIC_ASSET_PREFIXES = [
  '/template-thumbnails/',
  '/template-thumbnails-responsive/',
  '/v3-assets/',
  '/v3-assets-responsive/',
]

function missingStaticAsset404(): Plugin {
  const publicDir = path.resolve(import.meta.dirname, './public')
  return {
    name: 'missing-static-asset-404',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawPath = (req.url || '').split('?')[0]
        if (STATIC_ASSET_PREFIXES.some((prefix) => rawPath.startsWith(prefix))) {
          const decoded = decodeURIComponent(rawPath).replace(/^\/+/, '')
          const fullPath = path.resolve(publicDir, decoded)
          if (fullPath.startsWith(publicDir + path.sep) && !fs.existsSync(fullPath)) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'text/plain; charset=utf-8')
            res.end('Not found')
            return
          }
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), missingStaticAsset404()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react-router-dom',
      '@subframe/core',
      '@supabase/supabase-js',
    ],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
})
