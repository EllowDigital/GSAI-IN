import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface RefreshButtonProps {
  onRefresh: () => void | Promise<void>;
  isLoading?: boolean;
  className?: string;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'outline' | 'ghost';
  showText?: boolean;
}

export default function RefreshButton({
  onRefresh,
  isLoading = false,
  className,
  size = 'default',
  variant = 'outline',
  showText = true,
}: RefreshButtonProps) {
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const busy = isLoading || status === 'loading';
  const inFlight = useRef(false);
  useEffect(() => {
    if (status !== 'success' && status !== 'error') return;
    const timer = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  const refresh = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus('loading');
    try {
      await onRefresh();
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      inFlight.current = false;
    }
  };
  const label = busy
    ? 'Refreshing…'
    : status === 'success'
      ? 'Refreshed'
      : status === 'error'
        ? 'Refresh failed'
        : 'Refresh';
  const Icon = busy
    ? RefreshCw
    : status === 'success'
      ? Check
      : status === 'error'
        ? AlertCircle
        : RefreshCw;

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={busy}
      onClick={refresh}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-lg',
        !showText && 'h-10 w-10 shrink-0 p-0',
        className
      )}
    >
      <Icon
        className={cn(
          busy && 'animate-spin',
          status === 'error' && 'text-destructive',
          status === 'success' && 'text-emerald-700'
        )}
      />
      <span role="status" className={showText ? undefined : 'sr-only'}>
        {label}
      </span>
    </Button>
  );
}
