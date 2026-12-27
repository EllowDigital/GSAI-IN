// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CreatedLoginDetails } from './CreatedLoginDetails';
import { copyToClipboard } from '@/utils/copyText';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

vi.mock('@/utils/copyText', () => ({
  copyToClipboard: vi.fn(async () => true),
}));

it.each([320, 768, 1440])(
  'keeps credentials private and actions accessible at %i px',
  async (width) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('innerWidth', width);
    const root = createRoot(document.createElement('div'));
    const login = {
      loginId: 'GSAI-2027-0001',
      password: 'GSAI-STUDENT-2027',
      code: '0123456789abcdef01234567',
      delivery: 'accepted' as const,
    };
    try {
      await act(async () =>
        root.render(
          <Dialog defaultOpen>
            <DialogContent>
              <DialogTitle>Enrollment approved</DialogTitle>
              <DialogDescription>Account active</DialogDescription>
              <CreatedLoginDetails login={login} />
            </DialogContent>
          </Dialog>
        )
      );
      const modal = document.querySelector('[role="dialog"]')!;
      expect(modal.getAttribute('data-surface')).toBe('modal');
      expect(modal.textContent).toContain(login.loginId);
      expect(modal.textContent).not.toContain(login.code);
      expect(modal.textContent).not.toContain(login.password);
      const click = async (label: string) =>
        act(async () =>
          modal
            .querySelector<HTMLButtonElement>(
              'button[aria-label="' + label + '"]'
            )!
            .click()
        );
      await click('Show Temporary password');
      expect(modal.textContent).toContain(login.password);
      await click('Hide Temporary password');
      expect(modal.textContent).not.toContain(login.password);
      await click('Copy First-login code');
      expect(copyToClipboard).toHaveBeenCalledWith(login.code);
      expect(modal.textContent).not.toContain(login.code);
      await act(async () =>
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        )
      );
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
      vi.clearAllMocks();
    }
  }
);
