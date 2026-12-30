/**
 * Shown while the account page resolves.
 *
 * `/account` reads the session cookie, so it can never be prerendered — it is
 * rendered on demand every time. Without a loading state that wait is a frozen
 * page: the link is tapped, nothing moves, and the only feedback is the browser
 * spinner. This has the real page's banner, columns and corners, so content
 * replaces it rather than shoving it aside.
 */
export default function AccountLoading() {
  return (
    <div className="pb-[var(--spacing-section)]" aria-busy="true">
      <span className="sr-only">Loading your account</span>

      <section className="px-3 pt-3 md:px-4">
        <div className="on-forest rounded-[1.5rem] md:rounded-[1.75rem]">
          <div className="container-page py-9 md:py-12 lg:py-14">
            <div className="h-3 w-28 animate-pulse rounded-md bg-ink-50/15" />
            <div className="mt-6 h-12 w-72 max-w-full animate-pulse rounded-xl bg-ink-50/15" />
            <div className="mt-5 h-4 w-56 animate-pulse rounded-md bg-ink-50/15" />
            <div className="mt-9 grid max-w-2xl grid-cols-3 gap-6 border-t border-ink-50/15 pt-6 md:mt-12">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-ink-50/15" />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page mt-10 grid grid-cols-1 gap-10 md:mt-14 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-12 xl:gap-16">
        <section className="flex flex-col gap-3">
          <div className="mb-3 h-8 w-44 animate-pulse rounded-lg bg-surface-sunken" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[5.5rem] animate-pulse rounded-[1.25rem] border border-border-subtle bg-surface-sunken"
            />
          ))}
        </section>
        <aside className="h-80 animate-pulse rounded-[1.5rem] border border-border-subtle bg-surface-sunken" />
      </div>
    </div>
  );
}
