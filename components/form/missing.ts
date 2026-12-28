/** "Choose a room, a customer and a time." from what is still open, or null. */
export function chooseFirst(parts: (string | false)[]): string | null {
  const open = parts.filter((part): part is string => Boolean(part))
  if (open.length === 0) return null
  const last = open.pop()
  return `Choose ${open.length > 0 ? `${open.join(", ")} and ${last}` : last}.`
}
