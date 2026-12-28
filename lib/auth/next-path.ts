const HOME = "/today"

/** Where to go after logging in: a page of this app, or Today. The value comes from the address bar. */
export function nextPath(value: unknown, { allowAuth = false } = {}): string {
  if (typeof value !== "string" || !value.startsWith("/")) return HOME
  const here = "http://app.invalid"
  if (!URL.canParse(value, here)) return HOME
  const url = new URL(value, here)
  if (url.origin !== here || (!allowAuth && url.pathname.startsWith("/auth"))) return HOME
  return url.pathname + url.search
}
