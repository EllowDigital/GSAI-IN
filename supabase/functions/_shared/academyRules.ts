// Shared by the public form, the student portal and the Edge mailer.
export const mobilePattern = /^[6-9]\d{9}$/;
export function isContactEmail(value: string) {
  return (
    value.length <= 254 &&
    value.split('@')[0].length <= 64 &&
    /^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,63}$/i.test(
      value
    ) &&
    !value.toLowerCase().endsWith('@student.gsai.app')
  );
}
export function recipients(...values: unknown[]) {
  return [
    ...new Set(
      values
        .map((v) => (typeof v === 'string' ? v.trim().toLowerCase() : ''))
        .filter(isContactEmail)
    ),
  ];
}

export const publishingRule =
  'Important: Always publish content in the appropriate category. Do not publish everything under one category.';
export const publishingGuide = [
  ['Events', 'Activities organized by academies and organizations.'],
  ['Competitions', 'Championships, participation information, and results.'],
  ['Blogs', 'Informative and educational articles.'],
  ['News', 'Achievements, result announcements, and important developments.'],
  ['Gallery', 'Photographs and videos.'],
  ['Testimonials', 'Genuine reviews and feedback.'],
  ['Announcements', 'Recruitment, admissions, notices, and important updates.'],
] as const;
