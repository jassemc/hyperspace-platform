/** The API takes no more. */
export const SLUG_LENGTH = 64

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+/, "")

/** A name as the website and the API look it up: small letters, digits and _, a letter first. */
export function toSlug(name: string): string {
  const slug = plain(name)
  return (/^[0-9]/.test(slug) ? `n_${slug}` : slug).slice(0, SLUG_LENGTH).replace(/_+$/, "")
}

/** The same while it is still typed: a space is a _ at once, and stays at the end for the next word. */
export const typedSlug = (typed: string) => plain(typed).slice(0, SLUG_LENGTH)
