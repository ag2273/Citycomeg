/** Old addresses contain look-alike characters, such as a non-breaking hyphen in "dgs‑1008d". New ones use plain ones. */
export const plainSlug = (slug: string): string => slug.normalize('NFKC').replace(/[‐-―]/g, '-').toLowerCase();
