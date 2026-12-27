import { useEffect, useState } from 'react';

// Wake at the next expiry, including after a device has been asleep.
// A notice expiring does not generate a database change.
export function useNoticeTime(
  notices: readonly { expires_at: string | null }[]
) {
  const [now, setNow] = useState(() => Date.now());
  const next = notices.reduce((earliest, notice) => {
    const time = notice.expires_at ? Date.parse(notice.expires_at) : NaN;
    return time > now ? Math.min(earliest, time) : earliest;
  }, Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const tick = () => setNow(Date.now());
    const timer = setTimeout(
      tick,
      Math.min(2147483647, Math.max(0, next - Date.now()))
    );
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [next, now]);
  return now;
}
