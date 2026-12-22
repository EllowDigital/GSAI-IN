// Never use a user-supplied name or extension as a public storage path.
const imageExtensions = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
  ['image/gif', 'gif'],
]);

export const acceptedImageTypes = Array.from(imageExtensions.keys()).join(',');
export const imageFormats = 'JPG, PNG, WebP, AVIF or GIF up to 8 MB';

export function imageFileError(file: Pick<File, 'type' | 'size'>) {
  if (!imageExtensions.has(file.type))
    return 'Choose a JPG, PNG, WebP, AVIF or GIF image.';
  if (!file.size) return 'This file is empty. Choose a different image.';
  if (file.size > 8 * 1024 * 1024)
    return 'Choose an image no larger than 8 MB.';
  return null;
}

export function imageFileName(file: Pick<File, 'type'>) {
  const extension = imageExtensions.get(file.type);
  if (!extension) throw new Error('Unsupported image format.');
  // getRandomValues is also available when previewing on a LAN over HTTP.
  return crypto.getRandomValues(new Uint32Array(4)).join('-') + '.' + extension;
}
