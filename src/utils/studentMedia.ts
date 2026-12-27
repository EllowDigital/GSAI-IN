const formats = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);
export const photoTypes = [...formats.keys()].join(',');

export async function studentMediaExtension(
  file: File,
  kind: 'avatar' | 'certificate'
) {
  if (!file.size) throw new Error('This file is empty.');
  const limit = kind === 'avatar' ? 5 : 10;
  if (file.size > limit * 1024 * 1024)
    throw new Error('Choose a file up to ' + limit + ' MB.');
  if (kind === 'certificate' && file.type === 'application/pdf') {
    if ((await file.slice(0, 5).text()) !== '%PDF-')
      throw new Error('This PDF could not be opened.');
    return 'pdf';
  }
  const ext = formats.get(file.type);
  if (!ext)
    throw new Error(
      kind === 'avatar'
        ? 'Choose a JPEG, PNG or WebP photo.'
        : 'Choose a PDF, JPEG, PNG or WebP certificate.'
    );
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    return ext;
  } catch {
    throw new Error('This image could not be opened. Choose a different file.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
