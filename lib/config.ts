/** Made-up shops, for working on the screens without using up Google searches. */
export const SAMPLE_SHOPS = process.env.NEXT_PUBLIC_SAMPLE_SHOPS === "1";

/**
 * Off for round A. Google tags only about 2% of shops as halal (checked around
 * Kajang, December 2026), so this switch would hide nearly every shop.
 */
export const HALAL_SWITCH = false;
