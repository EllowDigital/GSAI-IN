import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import {
  validateSupabaseConfig,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
} from './constants';

const sessionKeys = {
  admin: 'gsai-admin-session',
  student: 'gsai-student-session',
  cms: 'gsai-cms-session',
} as const;
type SessionScope = keyof typeof sessionKeys;
function createPortalClient(scope: SessionScope) {
  validateSupabaseConfig();
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      // Password sign-in only. A callback on one portal must never enter a different session.
      detectSessionInUrl: false,
      storageKey: sessionKeys[scope],
    },
    realtime: { params: { eventsPerSecond: 10 } },
    global: {
      headers: {
        'X-Client-Info':
          scope === 'admin' ? 'supabase-js-web' : 'supabase-js-web-' + scope,
      },
    },
  });
}
const clients = new Map<SessionScope, ReturnType<typeof createPortalClient>>();
export function portalClient(scope: SessionScope) {
  const existing = clients.get(scope);
  if (existing) return existing;
  const client = createPortalClient(scope);
  clients.set(scope, client);
  return client;
}
