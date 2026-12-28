import { copyToClipboard } from '@/utils/copyText';

export async function sharePage(title: string, text: string) {
  const url = window.location.href;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }
  }
  await copyToClipboard(url);
}
