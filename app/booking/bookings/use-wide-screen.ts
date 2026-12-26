import { useSyncExternalStore } from "react"

/** From here the list has room for a panel at its side. */
const WIDE = "(width >= 64rem)"

function subscribe(changed: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener("change", changed)
  return () => query.removeEventListener("change", changed)
}

/** Null on the server, which cannot know. */
export function useWideScreen(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => null,
  )
}
