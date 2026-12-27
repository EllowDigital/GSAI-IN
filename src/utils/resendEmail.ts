import { supabase } from '@/services/supabase/client';
export async function sendFeeReminder(input: {
  to: string;
  amount: number;
  studentName: string;
  period: string;
  message: string;
  useDefaultMessage?: boolean;
}) {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: { kind: 'fee', ...input },
    timeout: 30000,
  });
  return !error && data?.success === true;
}
