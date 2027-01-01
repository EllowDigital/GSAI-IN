import { publicPages } from './buildPublicPages';
import { readPublicConfig } from './src/services/supabase/config';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { readFileSync } from 'node:fs';
import path from 'path';
import { componentTagger } from 'lovable-tagger';
import mkcert from 'vite-plugin-mkcert';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  if (mode === 'production') {
    const { errors } = readPublicConfig(env);

    if (
      Object.keys(env).some((k) =>
        /^VITE_.*(?:SERVICE_ROLE|PRIVATE_KEY|SECRET|DATABASE_URL|DB_PASSWORD)/i.test(
          k
        )
      )
    ) {
      errors.push(
        'Keep privileged configuration outside the Vite public environment.'
      );
    }

    if (errors.length) throw new Error(errors.join(' '));
  }

  const isDevelopment = mode === 'development';

  return {
    server: {
      host: '::',
      port: 8080,
      strictPort: true,

      // HTTPS is enabled only for local development.
      https: isDevelopment ? {} : undefined,
    },

    plugins: [
      // Generate locally trusted HTTPS certificates only in development.
      isDevelopment && mkcert(),

      react(),

      // ARD supports both discovery names. Maintain just one public catalog.
      {
        name: 'academy-discovery',

        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            req.url = req.url?.replace(
              /^\/\.well-known\/ai-catalog\.json(?=\?|$)/,
              '/.well-known/ard.json'
            );
            next();
          });
        },

        generateBundle() {
          const source = readFileSync('public/.well-known/ard.json', 'utf8');

          const catalog = JSON.parse(source);

          if (!Array.isArray(catalog.entries) || !catalog.entries.length) {
            this.error('The public ARD catalog must contain entries.');
          }

          this.emitFile({
            type: 'asset',
            fileName: '.well-known/ai-catalog.json',
            source,
          });
        },
      } satisfies Plugin,

      publicPages(env.VITE_ACADEMY_CONTACT_EMAIL?.trim() || undefined),

      isDevelopment && componentTagger(),
    ].filter(Boolean),

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    build: {
      target: 'es2020',
      minify: 'esbuild',
      sourcemap: false,
      cssCodeSplit: true,
      modulePreload: { polyfill: false },
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1500,
    },
  };
});
