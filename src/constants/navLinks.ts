// Standalone pages work on every route and do not depend on lazy home sections.
export const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about' },
  { name: 'Programs', href: '/programs' },
  { name: 'Competitions', href: '/competitions' },
  { name: 'Gallery', href: '/gallery' },
  { name: 'Events', href: '/events' },
  { name: 'News', href: '/news' },
  { name: 'Blog', href: '/blogs' },
  { name: 'FAQ', href: '/faq' },
  { name: 'Contact', href: '/contact' },
] as const;

export const academyLinks = [
  { name: 'Members', href: '/members' },
  { name: 'Coaches', href: '/coaches' },
  { name: 'Facilities', href: '/facilities' },
  { name: 'Achievements', href: '/achievements' },
  { name: 'Corporate training', href: '/corporate' },
  { name: 'Lucknow location', href: '/locations/lucknow' },
] as const;
