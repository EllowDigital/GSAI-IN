import { supabase } from './client';
export type EnrollmentActionEmailType = 'approved' | 'contacted' | 'rejected';
export async function notifyEnrollment(
  id: string,
  action: 'contacted' | 'rejected'
) {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: { kind: 'enrollment', id, action },
    timeout: 30000,
  });
  if (error) return 'failed';
  return data?.delivery ?? 'failed';
}
