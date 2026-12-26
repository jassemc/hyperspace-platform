/** A name as the website and the API look it up: small letters, digits and _, a letter first. */
export function toSlug(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
  return /^[0-9]/.test(slug) ? `n_${slug}` : slug
}
