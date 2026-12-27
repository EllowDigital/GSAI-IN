import { useState } from 'react';
import {
  Check,
  CircleAlert,
  Copy,
  Eye,
  EyeOff,
  LockKeyhole,
  MailCheck,
} from 'lucide-react';
import type { CreatedLogin } from '@/services/supabase/studentAccounts';
import { copyToClipboard } from '@/utils/copyText';
import { Button } from '@/components/ui/button';

export function LoginDetail({
  label,
  value,
  privateValue = false,
}: {
  label: string;
  value: string;
  privateValue?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const Toggle = revealed ? EyeOff : Eye;
  return (
    <div className="flex min-w-0 items-center gap-1 py-2 pl-3 pr-1 sm:pl-4 sm:pr-2">
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold leading-5">
          {privateValue && !revealed ? (
            <span
              aria-label="Hidden"
              className="select-none tracking-widest text-muted-foreground"
            >
              ••••••••
            </span>
          ) : (
            <code className="select-all break-all font-mono">{value}</code>
          )}
        </dd>
      </div>
      {privateValue && (
        <Button
          size="icon"
          variant="ghost"
          type="button"
          className="size-11 shrink-0 rounded-xl text-muted-foreground"
          aria-label={(revealed ? 'Hide ' : 'Show ') + label}
          aria-pressed={revealed}
          onClick={() => setRevealed(!revealed)}
        >
          <Toggle />
        </Button>
      )}
      <Button
        size="icon"
        variant="ghost"
        type="button"
        className="size-11 shrink-0 rounded-xl text-primary"
        aria-label={'Copy ' + label}
        onBlur={() => setCopied(false)}
        onClick={async () => {
          setCopied(await copyToClipboard(value));
        }}
      >
        {copied ? <Check className="text-emerald-700" /> : <Copy />}
      </Button>
    </div>
  );
}

export function CreatedLoginDetails({ login }: { login: CreatedLogin }) {
  const accepted = login.delivery === 'accepted';
  const StatusIcon = accepted ? MailCheck : CircleAlert;
  return (
    <div className="space-y-3">
      <div
        role="status"
        className={
          'flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm leading-5 ' +
          (accepted
            ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
            : 'bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100')
        }
      >
        <StatusIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          {accepted
            ? 'Login email accepted for delivery.'
            : login.delivery === 'missing'
              ? 'No email on file. Share the details privately before closing.'
              : login.delivery === 'processing'
                ? 'Email in progress. Check delivery before sending again.'
                : 'Email delivery unconfirmed. Share the details privately before closing.'}
        </p>
      </div>
      <dl className="divide-y overflow-hidden rounded-xl border bg-muted/30">
        <LoginDetail label="Student ID" value={login.loginId} />
        <LoginDetail
          label="Temporary password"
          value={login.password}
          privateValue
        />
        <LoginDetail label="First-login PIN" value={login.code} privateValue />
      </dl>
      <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        The PIN works once for 15 minutes. The student must set a new password.
        If it expires, issue a fresh PIN in Portal accounts.
      </p>
    </div>
  );
}
