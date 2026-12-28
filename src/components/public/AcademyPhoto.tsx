// Keep real campus, people and event photography separate from training illustrations.
const archive = {
  field: {
    slide: 5,
    alt: 'Students practicing outdoors on the training field',
    width: 680,
    height: 510,
  },
  podium: {
    slide: 9,
    alt: 'Medallists at the fourth National Kalarippayattu Championship',
    width: 1000,
    height: 750,
  },
  press: {
    slide: 8,
    alt: 'A martial artist speaking to reporters',
    width: 720,
    height: 405,
  },
  tournament: {
    slide: 10,
    alt: 'Two competitors and a referee on the tournament mat',
    width: 960,
    height: 631,
  },
  team: {
    slide: 1,
    alt: 'Academy students and instructors with medals and awards',
    width: 960,
    height: 640,
  },
  group: {
    slide: 3,
    alt: 'Students and instructors together after training in Lucknow',
    width: 680,
    height: 453,
  },
};
const training = {
  ritual: 'A martial artist tying a black belt',
  guard: 'A boxer practicing her guard with a coach',
  class: 'A karate instructor demonstrating a stance to students',
  kick: 'A taekwondo athlete practicing a high side kick',
};

export type AcademyScene = keyof typeof archive | keyof typeof training;
export default function AcademyPhoto({
  scene,
  priority = false,
  sizes = '(max-width: 760px) 94vw, (max-width: 1280px) 45vw, 570px',
}: {
  scene: AcademyScene;
  priority?: boolean;
  sizes?: string;
}) {
  const props = {
    loading: priority ? ('eager' as const) : ('lazy' as const),
    decoding: 'async' as const,
    className: 'academy-photo',
    'data-photo': scene,
  };
  if (scene in archive) {
    const { slide, alt, width, height } =
      archive[scene as keyof typeof archive];
    return (
      <img
        {...props}
        width={width}
        height={height}
        src={'/assets/hero/slider' + slide + '.webp'}
        alt={alt}
      />
    );
  }
  const base = '/assets/training/' + scene;
  return (
    <img
      {...props}
      width={756}
      height={504}
      sizes={sizes}
      srcSet={base + '-450.webp 450w, ' + base + '-756.webp 756w'}
      src={base + '-756.webp'}
      alt={training[scene as keyof typeof training]}
    />
  );
}
