import { useMemo, useSyncExternalStore } from "react"

const KEY = "menu-sections"
const NONE = "{}"
/** Used when the browser keeps nothing, as in some private windows. */
let unsaved = NONE
const listeners = new Set<() => void>()

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? unsaved
  } catch {
    return unsaved
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function parse(saved: string): Record<string, boolean> {
  try {
    return JSON.parse(saved) ?? {}
  } catch {
    return {}
  }
}

/**
 * The menu sections opened or closed by hand, by title. Kept in the browser:
 * each part of the app draws a menu of its own, which would forget them.
 */
export function useChosenSections() {
  const saved = useSyncExternalStore(subscribe, read, () => NONE)
  const chosen = useMemo(() => parse(saved), [saved])
  const choose = (title: string, open: boolean) => {
    unsaved = JSON.stringify({ ...parse(read()), [title]: open })
    try {
      localStorage.setItem(KEY, unsaved)
    } catch {
      // Then it lasts until the page is reloaded.
    }
    listeners.forEach((listener) => listener())
  }
  return { chosen, choose }
}
