import { withCors } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliverAnnouncement, site } from '../_shared/mailer.ts';
import { batchAnnouncement } from '../_shared/letters.ts';
import { recipients } from '../_shared/academyRules.ts';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

interface Payload {
  type?: 'event' | 'competition' | 'batch';
  title?: string;
  description?: string | null;
  date?: string;
  endDate?: string | null;
  location?: string | null;
  pageUrl?: string | null;
  testRecipient?: string | null;
}

Deno.serve(
  withCors(async (req) => {
    try {
      let userId = '';
      try {
        userId = await requireAdminUser(req);
      } catch (error) {
        if (error instanceof RequestAuthError) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: error.status,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({ error: 'Auth verification failed' }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
      if (!RESEND_API_KEY) {
        return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const payload = (await req.json()) as Payload;
      const type = payload.type;
      if (type !== 'event' && type !== 'competition' && type !== 'batch') {
        return new Response(
          JSON.stringify({ error: 'Invalid announcement type' }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );

      if (type !== 'batch' && (!payload.title?.trim() || !payload.date?.trim()))
        return Response.json(
          { error: 'Title and date required' },
          { status: 400 }
        );
      const addresses = new Set<string>();
      const testRecipient = payload.testRecipient?.trim();
      if (testRecipient) {
        if (!recipients(testRecipient).length)
          return Response.json({ error: 'Invalid recipient' }, { status: 400 });
        addresses.add(testRecipient.toLowerCase());
      } else {
        for (let start = 0; ; start += 500) {
          const { data, error } = await supabaseAdmin
            .from('enrollment_requests')
            .select('parent_email,student_email')
            .eq('status', 'approved')
            .order('id')
            .range(start, start + 499);
          if (error) throw error;
          for (const row of data)
            for (const email of recipients(row.student_email, row.parent_email))
              addresses.add(email);
          if (data.length < 500) break;
        }
        // Batch timings concern every current student, including those added
        // directly by the academy without an online admission request.
        if (type === 'batch')
          for (let start = 0; ; start += 500) {
            const { data, error } = await supabaseAdmin
              .from('students')
              .select('parent_email')
              .order('id')
              .range(start, start + 499);
            if (error) throw error;
            for (const row of data)
              for (const email of recipients(row.parent_email))
                addresses.add(email);
            if (data.length < 500) break;
          }
      }
      const page = payload.pageUrl?.startsWith(site + '/')
        ? payload.pageUrl
        : site + '/' + (type === 'competition' ? 'competitions' : 'events');

      const totalRecipients = addresses.size;
      const letter =
        type === 'batch'
          ? batchAnnouncement
          : {
              subject:
                (type === 'event' ? 'Academy event · ' : 'Competition · ') +
                payload.title!.trim(),
              intro: 'Visit the academy website for details and updates.',
              hi: {
                subject:
                  (type === 'event'
                    ? 'अकादमी का कार्यक्रम · '
                    : 'प्रतियोगिता · ') + payload.title!.trim(),
                intro: 'जानकारी और ताज़ा अपडेट के लिए अकादमी की वेबसाइट देखें।',
              },
              rows: [
                ['Details', payload.description?.trim()],
                [
                  'Date',
                  [payload.date, payload.endDate].filter(Boolean).join(' – '),
                ],
                ['Venue', payload.location],
              ] as [string, string][],
              action: [
                type === 'event' ? 'View event' : 'View competition',
                page,
              ] as [string, string],
            };
      const { sent, failed } = await deliverAnnouncement(addresses, letter);
      const { error: logError } = await supabaseAdmin
        .from('announcement_delivery_logs')
        .insert({
          announcement_type: type,
          announcement_title:
            type === 'batch'
              ? batchAnnouncement.subject
              : (payload.title || '').toString(),
          total_recipients: totalRecipients,
          sent_count: sent,
          failed_count: failed,
          triggered_by: userId,
          metadata: {
            date: payload.date || null,
            endDate: payload.endDate || null,
            location: payload.location || null,
            pageUrl: payload.pageUrl || null,
          },
        });

      if (logError) {
        console.error('Announcement delivery log unavailable');
      }

      return new Response(
        JSON.stringify({
          success: true,
          total: totalRecipients,
          sent,
          failed,
          log_saved: !logError,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    } catch (error) {
      const message = 'Unable to complete delivery';
      return new Response(JSON.stringify({ error: message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
