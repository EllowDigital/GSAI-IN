import { supabase } from './client';

// The server reads the saved batches itself, so the email always matches the
// student record. 'no_email' and 'no_batch' are not delivery failures.
export async function sendBatchEmail(
  studentId: string
): Promise<'sent' | 'no_email' | 'no_batch' | 'failed'> {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: { kind: 'batch', studentId },
    timeout: 30000,
  });
  if (error) return 'failed';
  if (data?.success === true) return 'sent';
  return data?.reason === 'no_email' || data?.reason === 'no_batch'
    ? data.reason
    : 'failed';
}

export async function sendBatchAnnouncement() {
  const { data, error } = await supabase.functions.invoke(
    'send-bulk-announcement',
    { body: { type: 'batch' }, timeout: 60000 }
  );
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  return data;
}
