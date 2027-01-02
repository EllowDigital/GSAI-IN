import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { sendBatchAnnouncement } from '@/services/supabase/batchEmail';
import { deliveryCounts, reportDelivery } from '@/utils/studentCommunication';
import { toast } from '@/hooks/useToast';
import { useQueryClient } from '@tanstack/react-query';
import { deliveryQueryKey } from './deliveryLogs';

// One notice to every family that batch timings are now in the portal.
// Nothing is sent until the admin confirms.
export default function BatchAnnouncementButton() {
  const [sending, setSending] = useState(false);
  const queryClient = useQueryClient();
  async function send() {
    setSending(true);
    try {
      reportDelivery('Email', deliveryCounts(await sendBatchAnnouncement()));
    } catch {
      toast.warning(
        'Email delivery unconfirmed.',
        'Check the batch notice log below before sending again.'
      );
    } finally {
      setSending(false);
      void queryClient.invalidateQueries({
        queryKey: deliveryQueryKey('batch'),
      });
    }
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={sending} className="shrink-0">
          <Megaphone />
          <span className="hidden md:inline">
            {sending ? 'Sending…' : 'Announce batch timings'}
          </span>
          <span className="md:hidden">{sending ? 'Sending…' : 'Announce'}</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Email every family about batches?</AlertDialogTitle>
          <AlertDialogDescription>
            One email goes to every student and parent address on record, saying
            that batch timings (morning, evening or both) are now shown in the
            student portal. Send this once.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={send}>Send to everyone</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
