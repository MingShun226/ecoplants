/**
 * Shown while checkout resolves.
 *
 * Checkout reads the session, so it renders on demand. This is the worst place
 * on the site for an unexplained pause — it is the step where someone is
 * deciding whether to trust the shop with money, and a dead screen after
 * "Checkout" reads as a failed payment attempt. The blocks have the real
 * page's cards, corners and columns, so the form arrives without anything
 * jumping.
 */
export default function CheckoutLoading() {
  return (
    <div className="container-page pb-[var(--spacing-section)] pt-6 md:pt-9" aria-busy="true">
      <span className="sr-only">Loading checkout</span>

      <div className="h-4 w-28 animate-pulse rounded-md bg-surface-sunken" />
      <div className="mt-5 h-12 w-56 animate-pulse rounded-xl bg-surface-sunken" />

      <div className="mt-8 grid grid-cols-1 gap-6 md:mt-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-8 xl:gap-12">
        <div className="flex flex-col gap-5 md:gap-6">
          {[0, 1].map((section) => (
            <div
              key={section}
              className="rounded-[1.5rem] border border-border-subtle bg-surface p-5 sm:p-7 md:p-9"
            >
              <div className="flex items-center gap-4">
                <div className="size-10 animate-pulse rounded-full bg-surface-sunken" />
                <div className="h-6 w-40 animate-pulse rounded-md bg-surface-sunken" />
              </div>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                {[0, 1, 2, 3].map((field) => (
                  <div key={field} className="flex flex-col gap-2">
                    <div className="h-3.5 w-24 animate-pulse rounded-md bg-surface-sunken" />
                    <div className="h-12 animate-pulse rounded-[0.875rem] bg-surface-sunken" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="h-[30rem] animate-pulse rounded-[1.75rem] bg-[var(--shop-forest)]/90" />
      </div>
    </div>
  );
}
