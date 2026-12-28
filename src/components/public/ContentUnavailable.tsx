import Seo from '@/components/seo/Seo';
import { Link } from 'react-router-dom';

type Props = {
  title: string;
  archive: string;
  label: string;
  failed: boolean;
  pending: boolean;
  onRetry: () => void;
};

export function ContentUnavailable({
  title,
  archive,
  label,
  failed,
  pending,
  onRetry,
}: Props) {
  return (
    <section
      aria-live="polite"
      className="section-shell grid min-h-[65vh] place-content-center gap-5 py-28 text-center text-bone"
    >
      <Seo
        title={title + ' unavailable | GSAI'}
        description={
          'Visit the academy ' + label + ' to explore current updates.'
        }
        noIndex
      />
      <h1 className="font-display text-4xl">
        {failed
          ? 'Unable to load this ' + title.toLowerCase()
          : title + ' not found'}
      </h1>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {failed && (
          <button
            type="button"
            className="gs-btn"
            onClick={onRetry}
            disabled={pending}
          >
            {pending ? 'Retrying…' : 'Try again'}
          </button>
        )}
        <Link to={archive} className="gs-btn-ghost">
          Back to {label}
        </Link>
      </div>
    </section>
  );
}
