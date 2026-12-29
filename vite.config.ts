import { publicPages } from './buildPublicPages';
import { readPublicConfig } from './src/services/supabase/config';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { componentTagger } from 'lovable-tagger';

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
    )
      errors.push(
        'Keep privileged configuration outside the Vite public environment.'
      );
    if (errors.length) throw new Error(errors.join(' '));
  }
  return {
    server: {
      host: '::',
      port: 8080,
      strictPort: true,
    },
    plugins: [
      react(),
      publicPages(env.VITE_ACADEMY_CONTACT_EMAIL?.trim() || undefined),
      mode === 'development' && componentTagger(),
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
