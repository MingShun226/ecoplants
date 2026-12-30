import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOGUE_TAG } from "@/lib/data/cache";

/**
 * Tell the storefront its data changed.
 *
 * Two caches hold catalogue data and both have to go: the prerendered pages
 * (`revalidatePath`) and the shared catalogue reads behind them
 * (`revalidateTag`, see lib/data/cache.ts). Dropping only the pages would
 * rebuild them from the same stale read.
 *
 * `expire: 0` rather than the "max" profile: someone who has just changed a
 * price in the panel, or bought the last plant, must not be shown the old
 * value on the very next page.
 *
 * Call from Server Actions and Route Handlers only.
 */
export function revalidateStorefront() {
  revalidateTag(CATALOGUE_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
