export const BRAND = 'Ghatak Sports Academy India';
export const ORIGIN = 'https://ghataksportsacademy.com';
export const PHONE = '+91 63941 35988';
export const STREET =
  'Badshah Kheda, Takrohi Road, near Balaji Chauraha, Indira Nagar';
export const ADDRESS = STREET + ', Lucknow, Uttar Pradesh 226028, India';
export const DIRECTIONS = 'https://maps.app.goo.gl/JQRsU9jEfZZY4TVL8';
export const CONTACT_FALLBACK = 'ghatakgsai@gmail.com';

// Only transform display copy. Preserve technical IDs, email addresses and URLs.
export function brandText(text: string) {
  return text.replace(
    /(?:https?:\/\/|www\.)[^\s<>"']+|[\w.+-]+@[\w.-]+|(?:\bghatak\s+sports\s+academy(?:,?\s+india)?(?:™|®)?(?:\s*\(GSAI\))?|\bGSAI\b(?![-_./@]\w)(?:™|®)?)/gi,
    (match) => (/^(?:https?:|www\.)|@/i.test(match) ? match : BRAND)
  );
}
