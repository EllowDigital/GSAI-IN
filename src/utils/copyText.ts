import { toast } from '@/hooks/useToast';
export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Copied!');
    return true;
  } catch {
    toast.error('Copy failed. Please copy manually.');
    return false;
  }
};
