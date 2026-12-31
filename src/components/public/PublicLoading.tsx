import { RefreshCw } from 'lucide-react';

type Layout =
  'mosaic' | 'cards' | 'gallery' | 'quotes' | 'detail' | 'page' | 'home';

function Lines() {
  return (
    <div className="space-y-4 p-5 sm:p-6">
      <div className="gs-placeholder h-4 w-1/3" />
      <div className="gs-placeholder h-6 w-5/6" />
      <div className="gs-placeholder h-4" />
      <div className="gs-placeholder h-4 w-2/3" />
    </div>
  );
}

export function PublicSkeleton({
  label,
  layout = 'cards',
  count = 3,
}: {
  label: string;
  layout?: Layout;
  count?: number;
}) {
  const full = layout === 'detail' || layout === 'page';
  return (
    <div
      className="col-span-full"
      role="status"
      aria-label={'Loading ' + label}
    >
      {layout === 'home' ? (
        <div aria-hidden className="gs-placeholder min-h-svh" />
      ) : layout === 'mosaic' ? (
        <div aria-hidden>
          <div className="home-gallery">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={
                  i === 0
                    ? 'gs-card gallery-feature overflow-hidden'
                    : 'gs-card overflow-hidden'
                }
              >
                <div
                  className={
                    i === 0
                      ? 'gs-placeholder aspect-[4/3]'
                      : 'gs-placeholder aspect-square'
                  }
                />
              </div>
            ))}
          </div>
          <div className="gs-placeholder mx-auto mt-6 h-12 w-48 sm:mt-8" />
        </div>
      ) : full ? (
        <div
          aria-hidden
          className={
            layout === 'detail'
              ? 'public-page-container max-w-4xl'
              : 'public-page-container'
          }
        >
          <div className="gs-placeholder mb-8 h-11 w-36" />
          <div className="gs-placeholder mb-5 h-14 w-2/3" />
          <div className="gs-placeholder mb-10 h-5 w-1/2" />
          {layout === 'detail' ? (
            <div className="gs-placeholder aspect-video" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="gs-card overflow-hidden">
                  <div className="gs-placeholder aspect-video" />
                  <Lines />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div
          aria-hidden
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
        >
          {Array.from({ length: count }, (_, i) =>
            layout === 'gallery' ? (
              <div key={i} className="gs-placeholder aspect-[4/3]" />
            ) : (
              <div key={i} className="gs-card overflow-hidden">
                {layout === 'cards' && (
                  <div className="gs-placeholder aspect-video" />
                )}
                <Lines />
                {layout === 'cards' && (
                  <div className="gs-placeholder mb-6 ml-6 mt-3 h-10 w-28" />
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

type NoticeProps = {
  label: string;
  empty?: string;
  retry?: () => void;
  busy?: boolean;
};
export function ListingNotice({ label, empty, retry, busy }: NoticeProps) {
  return (
    <div
      className="gs-card col-span-full grid justify-items-center gap-3 px-5 py-12 text-center"
      role={retry ? 'alert' : 'status'}
    >
      <p className="text-xl font-semibold">
        {retry ? 'Unable to load ' + label : empty}
      </p>
      <p className="max-w-md text-sm text-bone/70">
        {retry
          ? 'Check your connection and try again.'
          : 'Check back for new updates from the academy.'}
      </p>
      {retry && (
        <button
          type="button"
          disabled={busy}
          onClick={retry}
          className="gs-btn-ghost mt-3"
        >
          <RefreshCw aria-hidden size={16} />
          {busy ? 'Retrying…' : 'Try again'}
        </button>
      )}
    </div>
  );
}
