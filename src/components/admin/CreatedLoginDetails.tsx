import { Copy } from 'lucide-react';
import type { CreatedLogin } from '@/services/supabase/studentAccounts';
import { copyToClipboard } from '@/utils/copyText';
export function CreatedLoginDetails({ login }: { login: CreatedLogin }) {
  return (
    <div className="rounded-lg border border-border p-4 space-y-3 text-sm">
      <h3 className="font-semibold">Student account active</h3>
      <p
        role="status"
        className={
          login.delivery === 'accepted' ? 'text-emerald-600' : 'text-amber-600'
        }
      >
        {login.delivery === 'accepted'
          ? 'Email accepted for delivery to the registered contacts.'
          : login.delivery === 'missing'
            ? 'No valid email on file. Share these details privately.'
            : 'Email delivery unconfirmed. Share these details privately before closing.'}
      </p>
      {[
        ['Student ID', login.loginId],
        ['Temporary password', login.password],
        ['First login code', login.code],
      ].map(([label, value]) => (
        <div key={label}>
          <span className="text-xs text-muted-foreground">{label}</span>
          <div className="flex items-center justify-between gap-2">
            <code className="break-all">{value}</code>
            <button
              type="button"
              aria-label={'Copy ' + label}
              className="p-2 hover:text-primary"
              onClick={() => void copyToClipboard(value)}
            >
              <Copy size={15} />
            </button>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        The student must set a new password on first sign-in. These credentials
        are only shown once.
      </p>
    </div>
  );
}
