import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/services/supabase/constants';
import { getSupabaseAuthStorage } from '@/services/supabase/session';
import type { Database } from '@/services/supabase/types';
import AdminArea from './AdminArea';

// Keep simultaneous student, editor and administrator sessions independent.
const editorClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storageKey: 'gsai-cms-session',
    storage: getSupabaseAuthStorage(),
    detectSessionInUrl: false,
  },
});

export default function CmsPortal() {
  return <AdminArea editorClient={editorClient} />;
}
