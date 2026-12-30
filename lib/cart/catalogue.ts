import type { Product, ProductTranslation } from "@/types/catalog";

/**
 * The catalogue as the browser needs it.
 *
 * The basket and the plant finder are client components that are handed every
 * plant, on every page, so they can resolve a variant id or score an answer
 * without a round trip. Neither reads a description, a care guide or a second
 * photograph — but those were most of the bytes, repeated in three languages
 * for each plant. This keeps the `Product` shape, so nothing downstream
 * changes, and empties the fields only a product page shows.
 */
export function browserCatalogue(products: readonly Product[]): Product[] {
  return products.map((product) => {
    // The same picture `PlantImage` would choose from the full list.
    const image = product.images.find((i) => i.kind === "catalog") ?? product.images[0];

    return {
      ...product,
      images: image ? [image] : [],
      t: Object.fromEntries(
        Object.entries(product.t).map(([locale, tr]) => [
          locale,
          {
            name: tr.name,
            slug: tr.slug,
            tagline: "",
            description: "",
            careSummary: "",
          } satisfies ProductTranslation,
        ]),
      ) as Product["t"],
    };
  });
}
