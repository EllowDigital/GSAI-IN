// A belt, an open training journal and a target share a 64-unit drawing grid.
const marks = {
  belt: 'M4 22Q16 26 26 25L36 34L30 40L20 31L4 30Z M60 22Q46 26 38 25L32 30M60 22V30L45 31L38 37 M25 36L19 53L10 49L19 34 M40 34L53 47L45 52L33 40 M14 43L21 46 M43 39L37 43',
  study:
    'M32 20Q21 11 6 13V46Q20 44 32 52Q44 44 58 46V13Q43 11 32 20V52 M13 22Q20 21 26 26M13 30Q20 29 26 34M38 26Q44 21 51 22M38 34Q44 29 51 30',
  aim: 'M55 31A23 23 0 1 1 33 9M46 32A14 14 0 1 1 32 18M37 32A5 5 0 1 1 32 27 M32 32L48 16M47 17L47 10L54 3L54 10L61 10L54 17Z',
};
export function AcademyMark({
  kind,
  className,
}: {
  kind: keyof typeof marks;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
    >
      <path
        d={marks[kind]}
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
      />
    </svg>
  );
}

/** A rank stripe detail, adapted from the ends of a martial arts belt. */
export function RankStripes() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="rank-stripes"
      viewBox="0 0 54 14"
      fill="currentColor"
    >
      <path d="M0 10 5 4H31L26 10Z" />
      <path d="M29 10 34 4H42L37 10Z" />
      <path d="M40 10 45 4H53L48 10Z" />
    </svg>
  );
}

export function PracticeArc() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="practice-arc"
      viewBox="0 0 210 210"
      stroke="currentColor"
      fill="none"
    >
      <circle cx="105" cy="105" r="99" strokeOpacity=".35" />
      <circle
        cx="105"
        cy="105"
        r="91"
        strokeDasharray="1 7.66"
        strokeWidth="5"
        opacity=".7"
      />
      <path
        d="M6 105A99 99 0 0 1 105 6M105 204A99 99 0 0 0 204 105"
        strokeWidth="3"
      />
      <path d="M105 0v12M105 198v12M0 105h12M198 105h12" strokeWidth="2" />
    </svg>
  );
}
