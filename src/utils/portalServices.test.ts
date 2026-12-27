// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import {
  deliveryCounts,
  reportDelivery,
  validNotificationPath,
  sendQueuedAnnouncement,
} from './studentCommunication';
import { getManifestHrefForPath } from './pwa';
const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));
vi.mock('@/services/supabase/client', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));
vi.mock('@/hooks/useToast', () => ({ toast: mocks.toast }));
it('selects an app only for its own route group', () => {
  for (const scope of ['admin', 'cms', 'student']) {
    expect(getManifestHrefForPath('/' + scope + '/login')).toBe(
      '/manifest-' + scope + '.webmanifest'
    );
    expect(getManifestHrefForPath('/' + scope + 's')).toBe(
      '/manifest.webmanifest'
    );
  }
});
it('rejects unsafe and cross-portal notification links', () => {
  for (const url of [
    '//external.example',
    'https://external.example',
    '/news/../admin/dashboard',
    '/cms/login',
    '/%61dmin',
  ]) {
    expect(validNotificationPath(url, 'student')).toBe(false);
  }
  expect(
    validNotificationPath('/student/dashboard?tab=events', 'student')
  ).toBe(true);
  expect(validNotificationPath('/events', 'student')).toBe(true);
});
it('distinguishes provider acceptance, partial failure, no recipients and invalid reports', () => {
  const report = (sent: number, failed: number) =>
    reportDelivery(
      'Push',
      deliveryCounts({ success: true, sent, failed, total: sent + failed })
    );
  report(1, 0);
  report(1, 1);
  report(0, 2);
  report(0, 0);
  for (const method of Object.values(mocks.toast))
    expect(method).toHaveBeenCalledTimes(1);
  expect(() =>
    deliveryCounts({ success: true, total: 2, sent: 3, failed: 1 })
  ).toThrow();
});
it('does not repeat a send or report a failed save when email delivery is uncertain', async () => {
  mocks.invoke.mockRejectedValueOnce(new Error('offline'));
  await sendQueuedAnnouncement({
    type: 'event',
    title: 'Example',
    date: '2026-12-27',
  });
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
  expect(mocks.toast.warning).toHaveBeenLastCalledWith(
    expect.stringContaining('saved'),
    expect.any(String)
  );
});
