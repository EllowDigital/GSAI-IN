import { SectionHeader } from '@/components/home/SectionHeader';
import { Link } from 'react-router-dom';

const topics = [
  [
    'Which class should I try first?',
    'Think about the movements you enjoy. Boxing focuses on punches and footwork. Grappling starts with balance and position on the mat. For a mix of fitness and technique, ask a coach to help you compare a typical week in each class.',
    '/program-finder',
    'Find a program for your goals',
  ],
  [
    'When can children start karate?',
    'The karate program starts at age five. A beginner practises stances, blocks and strikes before combining them into forms called kata. Ask which group matches your child’s age and experience when booking a trial.',
    '/programs/karate',
    'Karate classes and timings',
  ],
  [
    'What happens in taekwondo training?',
    'Students practise kicks, balance and sequences called poomsae. Sparring is a separate skill. Before buying protective equipment, ask the coach which sessions include partner work.',
    '/programs/taekwondo',
    'Taekwondo age groups and batches',
  ],
  [
    'How do boxing, kickboxing and MMA differ?',
    'Boxing develops punches and defensive movement. Kickboxing adds kicks. Mixed martial arts also includes clinch work and grappling. The MMA program starts at age 16.',
    '/programs/mma',
    'MMA training in Lucknow',
  ],
  [
    'Can I join a women’s self-defence class?',
    'Ask about a women-only batch when arranging your first session. Self-defence classes cover recognising unsafe situations, keeping distance and practising escapes with a partner.',
    '/programs/self-defense',
    'Explore self-defence classes',
  ],
  [
    'What is Kalaripayattu?',
    'This martial art from Kerala uses low stances, kicks and flowing sequences to train balance, strength and mobility. Ask an instructor to show you a beginner sequence before choosing a batch.',
    '/programs/kalaripayattu',
    'Kalaripayattu class schedule',
  ],
  [
    'How do I apply for admission?',
    'Choose a program and complete the student and guardian sections of the form. Have the student’s Aadhaar number ready. Contact the academy to confirm the batch, fees and start date.',
    '/enroll',
    'Apply for admission online',
  ],
  [
    'How can I check coaching credentials?',
    'Review the instructors and their specialities. If you are working towards a belt or a competition, ask who conducts the grading, how it is assessed and which organisation issues the certificate.',
    '/coaches',
    'Meet the coaching team',
  ],
  [
    'How do students enter competitions?',
    'Discuss readiness with your coach before registering. Check the competition date, age division, weight category and required equipment. Enrolled students can use the student portal for registration.',
    '/competitions',
    'Check competition details',
  ],
];

export default function SeoContentSection() {
  return (
    <section
      id="about-academy"
      aria-labelledby="seo-content-heading"
      className="section-shell gs-section gs-section-alt"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="A guide for students and parents"
          title="Training"
          accent="in Lucknow"
          headingId="seo-content-heading"
          description="Choose a discipline, prepare for your first class and learn how students progress."
        />
        <div className="local-guide text-base leading-relaxed text-bone/75">
          <p>
            Start with the{' '}
            <Link to="/programs" className="text-ember hover:underline">
              program comparison
            </Link>{' '}
            to check ages and timings. Before travelling,{' '}
            <Link to="/contact#location" className="text-ember hover:underline">
              confirm the training centre
            </Link>{' '}
            for your chosen class. Ghatak Sports Academy India has centres in
            Indira Nagar and Matiyari.
          </p>
          {topics.map(([question, answer, path, label]) => (
            <details key={path}>
              <summary>
                <h3>{question}</h3>
              </summary>
              <p>
                {answer}{' '}
                <Link to={path} className="text-ember hover:underline">
                  {label}
                </Link>
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
