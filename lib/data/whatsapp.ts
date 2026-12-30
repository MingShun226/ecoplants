/**
 * The WhatsApp link, on its own.
 *
 * It used to live in `settings.ts`, beside the database read. The floating
 * WhatsApp button is a client component and imported it from there, which
 * pulled the whole Supabase client into the JavaScript every page ships — to
 * build a URL. A pure function with no imports keeps that out of the browser.
 */

/** wa.me wants E.164 without the plus, which is how the number is stored. */
export function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}
