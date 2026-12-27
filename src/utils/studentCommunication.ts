import { supabase } from '@/services/supabase/client';

import { toast } from '@/hooks/useToast';

interface BulkAnnouncementPayload {
  type: 'event' | 'competition';
  title: string;
  description?: string | null;
  date: string;
  endDate?: string | null;
  location?: string | null;
  pageUrl?: string | null;
}

export function deliveryCounts(value: unknown) {
  if (!value || typeof value !== 'object')
    throw new Error('Missing delivery report');
  const { success, total, sent, failed } = value as Record<string, unknown>;
  if (
    success !== true ||
    typeof total !== 'number' ||
    typeof sent !== 'number' ||
    typeof failed !== 'number' ||
    ![total, sent, failed].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    sent + failed !== total
  )
    throw new Error('Invalid delivery report');
  return { total, sent, failed };
}

export function reportDelivery(
  channel: 'Email' | 'Push',
  counts: ReturnType<typeof deliveryCounts>
) {
  const { total, sent, failed } = counts;
  if (!total)
    toast.info(
      channel + ' not sent',
      channel === 'Push'
        ? 'No subscribed devices for this audience.'
        : 'No eligible student email addresses.'
    );
  else if (!sent)
    toast.error(
      channel + ' delivery failed',
      'All ' + total + ' attempts failed.'
    );
  else if (failed)
    toast.warning(
      channel + ' partially sent',
      sent + ' of ' + total + ' accepted, ' + failed + ' failed.'
    );
  else toast.success(channel + ' sent', sent + ' of ' + total + ' accepted.');
}

// Saving the record and notifying recipients are distinct operations. Never
// ask a manager to repeat an insert when only the follow-up delivery failed.
export async function sendQueuedAnnouncement(payload: BulkAnnouncementPayload) {
  try {
    const { data, error } = await supabase.functions.invoke(
      'send-bulk-announcement',
      {
        body: payload,
      }
    );

    if (error) {
      throw new Error(error.message || 'Failed to send bulk announcement');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    reportDelivery('Email', deliveryCounts(data));
  } catch {
    toast.warning(
      'Record saved. Email delivery unconfirmed.',
      'Check the delivery log before sending again.'
    );
  }
}

export async function shareWhatsApp(message: string) {
  const text = message.trim();
  if (!text) return;
  try {
    const popup = window.open('about:blank', '_blank');
    if (popup) {
      popup.opener = null;
      popup.location.replace(
        'https://api.whatsapp.com/send?text=' + encodeURIComponent(text)
      );
      toast.info(
        'Choose recipients in WhatsApp',
        'Review the message before sending.'
      );
      return;
    }
  } catch {
    /* Fall back to copying on browsers that block pop-ups. */
  }
  try {
    await navigator.clipboard.writeText(text);
    toast.info('Message copied', 'Paste it into WhatsApp to share.');
  } catch {
    toast.warning(
      'WhatsApp could not open',
      'Use the share action on the saved record and allow pop-ups.'
    );
  }
}

export function validNotificationPath(
  value: string,
  scope: 'admin' | 'student'
) {
  const path = value.trim();
  if (!path) return true;
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\'))
    return false;
  try {
    const url = new URL(path, window.location.origin);
    const root = decodeURIComponent(url.pathname).toLowerCase().split('/')[1];
    return (
      url.origin === window.location.origin &&
      !['cms', scope === 'admin' ? 'student' : 'admin'].includes(root)
    );
  } catch {
    return false;
  }
}
