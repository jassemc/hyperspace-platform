/** The most names the API takes, and how long each may be. */
const MAX_GUESTS = 50
const MAX_NAME = 120

/** One name per line; empty lines do not count. */
export const guestNames = (typed: string): string[] =>
  typed
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean)

/** Why the list cannot be saved, or null. */
export function guestsProblem(typed: string): string | null {
  const names = guestNames(typed)
  if (names.length > MAX_GUESTS) return `At most ${MAX_GUESTS} guests fit on one booking. There are ${names.length} here.`
  const long = names.find((name) => name.length > MAX_NAME)
  return long ? `Put each guest on a line of their own: "${long.slice(0, 30)}…" is too long for one name.` : null
}
