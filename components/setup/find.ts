const plain = (words: string) =>
  words
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

/** Whether every word typed is somewhere in the text, whatever the accents and capitals. */
export function matches(text: string, typed: string): boolean {
  const found = plain(text)
  return plain(typed)
    .split(/\s+/)
    .every((word) => found.includes(word))
}

/** The groups that have rows, each with how many of them are found. */
export function groupCounts<T, G extends { id: string }>(
  groups: G[],
  rows: T[],
  groupOf: (row: T) => string,
  found: (row: T) => boolean
): (G & { count: number })[] {
  return groups
    .filter(({ id }) => rows.some((row) => groupOf(row) === id))
    .map((group) => ({ ...group, count: rows.filter((row) => groupOf(row) === group.id && found(row)).length }))
}
