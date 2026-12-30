/**
 * Shown while `/login` and `/signup` resolve.
 *
 * Both check for an existing session before rendering, so neither prerenders.
 * The skeleton stands in for the form only — the photograph and the tab control
 * above it are layout, already painted, and flashing a placeholder over them
 * would be motion for its own sake. The blocks match the real fields' height
 * and corner, so the form replaces them without anything moving.
 */
export default function AuthLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <span className="sr-only">Loading</span>

      <div className="flex flex-col gap-3">
        <div className="h-10 w-40 animate-pulse rounded-lg bg-surface-sunken" />
        <div className="h-4 w-full animate-pulse rounded-md bg-surface-sunken" />
      </div>

      {[0, 1].map((field) => (
        <div key={field} className="flex flex-col gap-2">
          <div className="h-3.5 w-28 animate-pulse rounded-md bg-surface-sunken" />
          <div className="h-12 animate-pulse rounded-[0.875rem] border border-border-subtle bg-surface-sunken" />
        </div>
      ))}

      <div className="h-[3.125rem] animate-pulse rounded-full bg-surface-sunken" />
    </div>
  );
}
