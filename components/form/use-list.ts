"use client"

import { useEffect, useState } from "react"

type Load = () => Promise<{ results?: unknown }>

/**
 * A list to choose from: null until it is there. `failed` keeps a list that
 * could not be read from looking empty. Give it a `load` defined outside the
 * component, or a memoized one; null loads nothing.
 */
export function useList<T>(load: Load | null): { items: T[] | null; failed: boolean } {
  const [answer, setAnswer] = useState<{ load: Load; items: T[] | null } | null>(null)

  useEffect(() => {
    if (!load) return
    let cancelled = false
    load()
      .then((page) => !cancelled && setAnswer({ load, items: (page.results ?? []) as T[] }))
      .catch((error) => {
        console.error("Failed to load a list for the form", error)
        if (!cancelled) setAnswer({ load, items: null })
      })
    return () => {
      cancelled = true
    }
  }, [load])

  const current = answer?.load === load ? answer : null
  return { items: current?.items ?? null, failed: current !== null && current.items === null }
}
