import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { deliver, mailKey, site } from '../_shared/mailer.ts';
import { recipients } from '../_shared/academyRules.ts';
import { RequestAuthError, requireAdminUser } from '../_shared/adminAuth.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Payload {
  type?: 'event' | 'competition';
  title?: string;
  description?: string | null;
  date?: string;
  endDate?: string | null;
  location?: string | null;
  pageUrl?: string | null;
  testRecipient?: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    let userId = '';
    try {
      userId = await requireAdminUser(req);
    } catch (error) {
      if (error instanceof RequestAuthError) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: error.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({ error: 'Auth verification failed' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload = (await req.json()) as Payload;
    const type = payload.type;
    if (type !== 'event' && type !== 'competition') {
      return new Response(
        JSON.stringify({ error: 'Invalid announcement type' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    if (!payload.title?.trim() || !payload.date?.trim())
      return Response.json(
        { error: 'Title and date required' },
        { status: 400, headers: corsHeaders }
      );
    const addresses = new Set<string>();
    const testRecipient = payload.testRecipient?.trim();
    if (testRecipient) {
      if (!recipients(testRecipient).length)
        return Response.json(
          { error: 'Invalid recipient' },
          { status: 400, headers: corsHeaders }
        );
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
    }
    const page = payload.pageUrl?.startsWith(site + '/')
      ? payload.pageUrl
      : site + '/' + (type === 'competition' ? 'competitions' : 'events');
    let sent = 0,
      failed = 0;
    const totalRecipients = addresses.size;
    const letter = {
      subject:
        (type === 'event' ? 'Academy event · ' : 'Competition · ') +
        payload.title.trim(),
      intro:
        payload.description?.trim() ||
        'Please check the details below and visit the academy website for the latest information.',
      rows: [
        ['Date', [payload.date, payload.endDate].filter(Boolean).join(' – ')],
        ['Venue', payload.location],
      ] as [string, string][],
      action: [type === 'event' ? 'View event' : 'View competition', page] as [
        string,
        string,
      ],
    };
    for (const email of addresses) {
      const key = await mailKey(JSON.stringify([email, letter]));
      const result = await deliver(
        'updates',
        [email],
        letter,
        'announcement/' + key
      );
      if (result.ok) sent++;
      else failed++;
    }
    const { error: logError } = await supabaseAdmin
      .from('announcement_delivery_logs')
      .insert({
        announcement_type: type,
        announcement_title: (payload.title || '').toString(),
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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    const message = 'Unable to complete delivery';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
