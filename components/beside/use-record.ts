import { useEffect, useRef, useState } from "react"

/**
 * The record with this id: from the rows on screen, or read on its own when it
 * is not among them, because it came from a link or just left the list.
 */
export function useRecord<T extends { id: string }>({
  id,
  rows,
  version = rows,
  load,
}: Readonly<{
  id: string | null
  rows: T[] | null
  /** New after every refresh, when a record that is not among the rows is read again. */
  version?: unknown
  /** Must stay the same function between renders. */
  load: (id: string, known: T | null) => Promise<T | null>
}>) {
  const row = rows?.find((one) => one.id === id)
  const known = useRef<T | null>(null)
  const [last, setLast] = useState<{
    id: string
    record: T | null
    /** What was on screen when it was read. */
    version: unknown
  } | null>(null)

  useEffect(() => {
    if (!id) return
    // Kept, so the panel stays while a record that left the list is read again.
    if (row) {
      known.current = row
      return setLast({ id, record: row, version })
    }
    let stale = false
    const before = known.current?.id === id ? known.current : null
    load(id, before)
      .catch(() => null)
      .then((found) => {
        if (stale) return
        // A failed second read keeps what was on screen.
        known.current = found ?? before
        setLast({ id, record: known.current, version })
      })
    return () => {
      stale = true
    }
  }, [id, row, version, load])

  return {
    /** Undefined while loading, null when it could not be loaded. */
    record: row ?? (last?.id === id ? last?.record : undefined),
    /** Being read again after the list changed, so it may be out of date. */
    checking: Boolean(id && !row && last?.version !== version),
  }
}
