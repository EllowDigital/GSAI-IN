import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { supabase } from '@/services/supabase/client';
import { toast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';

export default function FeeReceiptLink({
  client,
  receipt,
}: {
  client: typeof supabase;
  receipt: string;
}) {
  const [busy, setBusy] = useState(false);
  async function download() {
    const path = receipt.split('?')[0].split('/').pop();
    if (!path || busy) return;
    setBusy(true);
    try {
      const { data, error } = await client.storage
        .from('fees')
        .createSignedUrl(path, 60, { download: true });
      if (error || !data?.signedUrl) throw error;
      const link = document.createElement('a');
      link.href = data.signedUrl;
      link.rel = 'noopener noreferrer';
      link.download = path;
      link.click();
    } catch {
      toast.error(
        'Could not download this receipt. Try again or contact the academy.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={busy}
      onClick={download}
      title="Download receipt"
      aria-label="Download receipt"
    >
      {busy ? <Loader2 className="animate-spin" /> : <Download />}
    </Button>
  );
}
