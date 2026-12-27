import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase/client';
import { fetchAccess } from '@/services/supabase/cms';
import { toast } from '@/hooks/useToast';

type AdminAuthContextType = {
  session: Session | null;
  client: typeof supabase;
  isEditorPortal: boolean;
  userEmail: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  accessError: boolean;
  retryAccess: () => void;
  can: (permission: string) => boolean;
  accessKey: string;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export function AdminAuthProvider({
  children,
  editorClient,
}: {
  children: ReactNode;
  editorClient?: typeof supabase;
}) {
  const client = editorClient ?? supabase;
  const isEditorPortal = !!editorClient;
  // INITIAL_SESSION and subsequent account changes use the same verification path.
  const [session, setSession] = useState<Session | null | undefined>();
  useEffect(() => {
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => subscription.unsubscribe();
  }, [client]);
  const access = useQuery({
    queryKey: ['cms-access', isEditorPortal, session?.user.id],
    enabled: !!session,
    queryFn: ({ signal }) => fetchAccess(signal, editorClient),
    gcTime: 0,
    staleTime: 15_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: 'always',
    retry: 1,
    networkMode: 'always',
  });
  const verified = session && !access.isError ? access.data : undefined;
  const isAdmin = !isEditorPortal && verified?.is_admin === true;
  const can = useCallback(
    (permission: string) =>
      isAdmin ||
      (isEditorPortal && !!verified?.permissions.includes(permission)),
    [isAdmin, isEditorPortal, verified]
  );
  const accessKey = JSON.stringify([
    session?.user.id,
    isAdmin,
    [...(verified?.permissions ?? [])].sort(),
  ]);

  async function signIn(login: string, password: string) {
    const id = login.trim().toLowerCase();
    const email =
      isEditorPortal && !id.includes('@') ? id + '@student.gsai.app' : id;
    const { error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  }
  async function signOut() {
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      toast.error('Sign out failed', 'Check your connection and try again.');
    }
  }
  return (
    <AdminAuthContext.Provider
      value={{
        client,
        isEditorPortal,
        session: session ?? null,
        userEmail: session?.user.email ?? null,
        isAdmin,
        isLoading: session === undefined || (!!session && access.isPending),
        accessError: !!session && access.isError,
        retryAccess: () => void access.refetch(),
        can,
        accessKey,
        signIn,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}
export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error('AdminAuthProvider is missing');
  return value;
}
