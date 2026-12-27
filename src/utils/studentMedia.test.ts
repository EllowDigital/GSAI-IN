// @vitest-environment node
import { expect, it } from 'vitest';
import { studentMediaExtension } from './studentMedia';

it('rejects empty, oversized and unsupported photo uploads', async () => {
  await expect(
    studentMediaExtension(
      new File([], 'empty.png', { type: 'image/png' }),
      'avatar'
    )
  ).rejects.toThrow(/empty/);
  await expect(
    studentMediaExtension(
      new File(['not an image'], 'photo.jpg', { type: 'text/html' }),
      'avatar'
    )
  ).rejects.toThrow(/JPEG/);
  await expect(
    studentMediaExtension(
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.jpg', {
        type: 'image/jpeg',
      }),
      'avatar'
    )
  ).rejects.toThrow(/5 MB/);
});

it('checks PDF signatures and ignores user supplied filename extensions', async () => {
  const pdf = (header: string) =>
    new File([header], 'name.html', { type: 'application/pdf' });
  await expect(
    studentMediaExtension(pdf('<html>'), 'certificate')
  ).rejects.toThrow(/PDF/);
  expect(await studentMediaExtension(pdf('%PDF-1.7'), 'certificate')).toBe(
    'pdf'
  );
  await expect(
    studentMediaExtension(pdf('%PDF-1.7'), 'avatar')
  ).rejects.toThrow(/JPEG/);
});
