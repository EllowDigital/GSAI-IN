import { readPublicConfig } from './config';

const config = readPublicConfig({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID,
});
export const SUPABASE_URL = config.url;
export const SUPABASE_ANON_KEY = config.key;
export const IS_SUPABASE_CONFIGURED = config.errors.length === 0;
export function validateSupabaseConfig() {
  if (IS_SUPABASE_CONFIGURED) return;
  if (typeof document !== 'undefined') {
    const root = document.getElementById('root');
    if (root)
      root.textContent =
        'The academy connection is unavailable. Please contact the site administrator.';
  }
  throw new Error(config.errors.join(' '));
}
