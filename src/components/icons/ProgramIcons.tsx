import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Front stance with a straight punch and a tied belt. */
export function KarateIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="30" cy="10" r="5" />
      <path d="M30 17v19" />
      <path d="M30 22h22" />
      <path d="M30 23l-9 5 5 5" />
      <path d="M30 36l12 9 2 13" />
      <path d="M30 36L18 47l-6 11" />
      <path d="M25 36h10M33 36l3 7" strokeWidth={2.5} />
    </Base>
  );
}

/** High side kick. */
export function TaekwondoIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="15" cy="16" r="5" />
      <path d="M19 21l10 14" />
      <path d="M29 35l14-11 15-10" />
      <path d="M29 35l-3 12 3 11" />
      <path d="M21 24l-10 6" />
      <path d="M22 24l10-3" />
    </Base>
  );
}

/** Boxing glove. */
export function BoxingIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M22 42V24a13 13 0 0113-13h4a11 11 0 0111 11v9a11 11 0 01-11 11H22z" />
      <path d="M22 26h-3a6.5 6.5 0 000 13h3" />
      <path d="M33 22h11" strokeWidth={2.5} />
      <rect x="22" y="46" width="18" height="9" rx="2" />
    </Base>
  );
}

/** Guard up with a driving knee. */
export function KickboxingIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="24" cy="11" r="5" />
      <path d="M25 18l3 18" />
      <path d="M26 23l9-4v-7" />
      <path d="M25 24l-8 3 2-9" />
      <path d="M28 36l15-5-2 15" />
      <path d="M28 36l-4 11 2 11" />
      <circle cx="35" cy="10" r="2.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="16" r="2.5" fill="currentColor" stroke="none" />
    </Base>
  );
}

/** Two athletes locked in a clinch. */
export function GrapplingIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="19" cy="15" r="5" />
      <circle cx="45" cy="15" r="5" />
      <path d="M21 21l6 17" />
      <path d="M43 21l-6 17" />
      <path d="M22 24l19-2" />
      <path d="M42 26l-17 3" />
      <path d="M27 38L16 48l-3 10" />
      <path d="M27 38l3 12-3 8" />
      <path d="M37 38l11 10 3 10" />
      <path d="M37 38l-3 12 3 8" />
    </Base>
  );
}

/** Cage octagon around a clenched fist. */
export function MmaIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M22 6h20l16 16v20L42 58H22L6 42V22z" />
      <path d="M23 27a3 3 0 013-3h14a3 3 0 013 3v9a7 7 0 01-7 7h-6a7 7 0 01-7-7z" />
      <path d="M28 24v8M33 24v8M38 24v8" strokeWidth={2.5} />
      <path d="M23 33h-1a3 3 0 000 6h2" strokeWidth={2.5} />
    </Base>
  );
}

/** Kalari sword (val) crossing a round shield (paricha). */
export function KalaripayattuIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="25" cy="38" r="17" />
      <circle cx="25" cy="38" r="5" />
      <path d="M25 21v4M25 51v4M8 38h4M38 38h4" strokeWidth={2.5} />
      <path d="M38 26L58 6l-2 9-13 15" />
      <path d="M34 22l8 8" />
    </Base>
  );
}

/** Shield with a blocking forearm. */
export function SelfDefenseIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M32 6l20 7v16c0 13-8 22-20 29-12-7-20-16-20-29V13z" />
      <path d="M24 40l7-7 5 3 6-14" />
      <circle cx="43" cy="20" r="2.5" fill="currentColor" stroke="none" />
    </Base>
  );
}

/** Flame over a heartbeat line. */
export function FatLossIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M32 5c2 9 13 14 13 27a13 13 0 01-26 0c0-5 2-9 5-12 1 4 3 6 5 6-1-8 1-15 3-21z" />
      <path d="M6 54h14l4-7 6 12 5-9 3 4h20" />
    </Base>
  );
}

const ICONS: Record<string, (props: IconProps) => JSX.Element> = {
  karate: KarateIcon,
  taekwondo: TaekwondoIcon,
  boxing: BoxingIcon,
  kickboxing: KickboxingIcon,
  grappling: GrapplingIcon,
  mma: MmaIcon,
  kalaripayattu: KalaripayattuIcon,
  'self-defense': SelfDefenseIcon,
  'fat-loss': FatLossIcon,
};

/** Line icon for a programme, looked up by its slug. */
export function ProgramIcon({ slug, ...props }: IconProps & { slug: string }) {
  const Icon = ICONS[slug] ?? KarateIcon;
  return <Icon {...props} />;
}

export default ProgramIcon;
