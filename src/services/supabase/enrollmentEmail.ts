import {supabase} from './client';
export type EnrollmentActionEmailType='contacted'|'approved'|'rejected';
  const getEmailSentFlagColumn = (action: EnrollmentActionEmailType) => {
    switch (action) {
      case 'contacted':
        return 'contacted_email_sent';
      case 'approved':
        return 'approved_email_sent';
      case 'rejected':
      default:
        return 'rejected_email_sent';
    }
  };

export const claimEnrollmentEmailEvent = async ({
    requestId,
    action,
    recipientEmail,
    subject,
  }: {
    requestId: string;
    action: EnrollmentActionEmailType;
    recipientEmail: string;
    subject: string;
  }) => {
    const idempotencyKey = `${requestId}:${action}:${crypto.randomUUID()}`;
    const sentFlagColumn = getEmailSentFlagColumn(action);

    const { data: flagData, error: flagError } = (await supabase
      .from('enrollment_requests')
      .select(sentFlagColumn)
      .eq('id', requestId)
      .maybeSingle());

    if (flagError) throw flagError;
    if (flagData?.[sentFlagColumn]) {
      return {
        shouldSend: false,
        reason: 'already_sent',
      } as const;
    }

    const { data, error } = (await supabase
      .from('enrollment_email_events')
      .insert({
        enrollment_request_id: requestId,
        action,
        idempotency_key: idempotencyKey,
        status: 'processing',
        recipient_email: recipientEmail,
        subject,
      })
      .select('id')
      .single());

    if (error) {
      if ((error)?.code === '23505') {
        return {
          shouldSend: false,
          reason: 'duplicate_or_processing',
        } as const;
      }
      throw error;
    }

    return {
      shouldSend: true,
      eventId: data.id,
    } as const;
  };


// The unique active action index protects concurrent claims. The database
// trigger updates both the sent flag and its timestamp in the same transaction.
export async function deliverClaimedEmail(eventId:string,send:()=>Promise<boolean>){
  let sent=false;
  try {
    sent=await send();
  } finally {
    const {error}=await supabase.from('enrollment_email_events').update({
      status:sent?'sent':'failed',
      sent_at:sent?new Date().toISOString():null,
      error_message:sent?null:'Email delivery failed',
    }).eq('id',eventId).eq('status','processing').select('id').single();
    if(error)throw new Error('Delivery status could not be saved. Check the delivery log before retrying.');
  }
  return sent;
}
