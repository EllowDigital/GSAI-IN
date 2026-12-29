import type { Program } from '../constants/programsData.ts';

export type Page = {
  path: string;
  heading: string;
  description: string;
  image?: string;
  imageAlt?: string;
  course?: Program;
  detail?: 'blog' | 'news' | 'event';
  published?: string | null;
  start?: string | null;
  end?: string | null;
  location?: string | null;
};

const routes = {
  '/': [
    'Martial Arts Classes in Lucknow',
    'Explore martial arts and fitness training for children, teens and adults in Lucknow. Compare nine programs, meet the coaches and arrange a trial class.',
  ],
  '/programs': [
    'Martial Arts & Boxing Classes in Lucknow',
    'Compare karate, taekwondo, boxing, MMA and five other training programs in Lucknow by age, experience, class timings and goals.',
  ],
  '/program-finder': [
    'Find a Martial Arts Program',
    'Choosing your first martial art? Share your age group, interests and experience to find a suitable training program and compare classes in Lucknow.',
  ],
  '/locations/lucknow': [
    'Martial Arts in Indira Nagar, Lucknow',
    'Find the Indira Nagar training centre near Balaji Chauraha on Takrohi Road. Get directions, compare classes and plan your first visit in Lucknow.',
  ],
  '/enroll': [
    'Sports Academy Admission in Lucknow',
    'Apply online for martial arts and fitness coaching in Lucknow. Check the student and guardian details you need and choose a training program.',
  ],
  '/faq': [
    'Martial Arts Fees, Trials & Admission FAQs',
    'What age can children start karate? How do I book a trial? Get answers about training schedules, fees, equipment and admission documents in Lucknow.',
  ],
  '/about': [
    'About Our Martial Arts Academy',
    'Get to know the story behind Ghatak Sports Academy India, its founder, the values taught on the mat and the training community in Lucknow.',
  ],
  '/coaches': [
    'Martial Arts Coaches in Lucknow',
    'Meet the instructors who teach martial arts and combat sports in Lucknow. Explore their specialities and coaching experience before choosing a class.',
  ],
  '/members': [
    'Academy Leadership & Members',
    'Meet founder and director Nitesh Yadav and the people behind student development and sports training at Ghatak Sports Academy India.',
  ],
  '/facilities': [
    'Training Facilities in Lucknow',
    'Explore the training spaces, mats and equipment students use for martial arts and fitness at our Indira Nagar and Matiyari centres in Lucknow.',
  ],
  '/achievements': [
    'Student Medals & Championships',
    'Explore student milestones and tournament achievements from the martial arts and combat sports community at Ghatak Sports Academy India.',
  ],
  '/gallery': [
    'Training & Tournament Photos',
    'See students and coaches in action in Lucknow. Browse photos of martial arts classes, workshops, competition days and academy celebrations.',
  ],
  '/events': [
    'Martial Arts Events & Workshops',
    'Plan your next academy event. Find dates, locations and details for martial arts workshops, seminars and tournaments.',
  ],
  '/competitions': [
    'Sports Competitions & Registration',
    'Browse tournaments and championships, check competition details and learn how to register through the student portal.',
  ],
  '/blogs': [
    'Martial Arts Training Blog',
    'Read practical coaching advice, training tips and student stories from the martial arts community at Ghatak Sports Academy India.',
  ],
  '/news': [
    'Academy News & Announcements',
    'Catch up on student achievements, sports announcements and the latest updates from Ghatak Sports Academy India in Lucknow.',
  ],
  '/contact': [
    'Contact the Lucknow Academy',
    'Call, email or message the academy about trial classes, batch timings and fees. Find directions to the Indira Nagar and Matiyari training centres.',
  ],
  '/corporate': [
    'Corporate Self-Defence Workshops',
    'Enquire about self-defence workshops, workplace safety sessions and team training for organisations in Lucknow and across Uttar Pradesh.',
  ],
  '/citations': [
    'Academy Address & Directory',
    'Find the official academy address in Indira Nagar, phone numbers, map links and social profiles for Ghatak Sports Academy India.',
  ],
  '/press': [
    'Press Kit & Media Enquiries',
    'Download the academy logo and media banner, request a founder biography or tournament photography and contact the team for interviews.',
  ],
  '/privacy': [
    'Privacy Policy',
    'Learn how Ghatak Sports Academy India collects and uses information, handles cookies and responds to questions about your personal data.',
  ],
  '/terms': [
    'Terms & Conditions',
    'Read the terms for participation in academy training, including student conduct, safety, fees, attendance and membership conditions.',
  ],
};

export type PagePath = keyof typeof routes;
export const pagePaths = Object.keys(routes) as PagePath[];

export function staticPage(path: PagePath): Page {
  const [heading, description] = routes[path];
  return { path, heading, description };
}

const disciplines: Record<string, [string, string]> = {
  karate: [
    'Karate Classes',
    'Learn strikes, blocks, kata and sparring in karate classes for children and adults. Check belt progression, age groups and batch timings.',
  ],
  taekwondo: [
    'Taekwondo Classes',
    'Explore taekwondo for children and adults in Lucknow, from basic kicks to poomsae and competitive sparring. See age groups and class timings.',
  ],
  boxing: [
    'Boxing Classes',
    'Learn footwork, combinations, defensive movement and bag work with a boxing coach in Lucknow. Check beginner options and training times.',
  ],
  kickboxing: [
    'Kickboxing Training',
    'Combine punches, kicks and footwork in a coached kickboxing class. Check class timings, experience levels and admission details in Lucknow.',
  ],
  grappling: [
    'Grappling & Brazilian Jiu-Jitsu',
    'Learn takedowns, escapes and ground control in Lucknow. Explore grappling and Brazilian jiu-jitsu techniques, age requirements and training times.',
  ],
  mma: [
    'MMA Training',
    'Build striking, clinch and ground skills in mixed martial arts training in Lucknow. Review the experience level, weekly schedule and enrolment process.',
  ],
  kalaripayattu: [
    'Kalaripayattu Classes',
    'Discover traditional Indian martial arts through Kalaripayattu training in Lucknow. See the movement practice, age groups and weekly class schedule.',
  ],
  'self-defense': [
    'Self-Defence Classes',
    'Learn awareness, practical escapes and self-defence skills in Lucknow. Ask about women’s batches and find the right class for your age group.',
  ],
  'fat-loss': [
    'Fitness & Fat Loss Training',
    'Explore coached fitness and conditioning sessions in Lucknow. Check training intensity, class duration and weekly timings before you enrol.',
  ],
};

export function programPage(program: Program): Page {
  const [name, description] = disciplines[program.slug] ?? [
    program.title + ' Training',
    program.fullDescription,
  ];
  return {
    path: '/programs/' + program.slug,
    heading: name + ' in Lucknow',
    description,
    course: program,
  };
}
