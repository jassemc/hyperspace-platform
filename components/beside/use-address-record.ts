"use client"

import { useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { withRecord } from "./address"
import { useRecord } from "./use-record"

/**
 * The record open beside a list, named in the address so it can be linked. It
 * changes in the browser only: the rows are on screen already, and a click
 * should not load the whole page again.
 */
export function useAddressRecord<T extends { id: string }>({
  param,
  tab,
  enabled = true,
  ...source
}: Readonly<{
  /** The part of the address that names it, e.g. "booking". */
  param: string
  /** The tab a list chose itself, kept in the address while a record is open. */
  tab?: string
  /** False where nothing opens beside the list. */
  enabled?: boolean
  rows: T[] | null
  version?: unknown
  load: (id: string, known: T | null) => Promise<T | null>
}>) {
  const params = useSearchParams()
  const id = enabled ? params.get(param) : null
  const { record, checking } = useRecord({ id, ...source })

  // Opened from the search, the address names no tab: without one, answering the
  // last request would swap the list under the open booking.
  const pinned = !tab || !id || params.has("status")
  useEffect(() => {
    if (!pinned) window.history.replaceState(null, "", withRecord(params, param, id, tab))
  }, [pinned, params, param, id, tab])

  return {
    id,
    record,
    checking,
    hrefFor: (next: string) => withRecord(params, param, next, tab),
    select: (next: string | null) => window.history.pushState(null, "", withRecord(params, param, next, tab)),
  }
}

export type AddressRecord<T extends { id: string }> = ReturnType<typeof useAddressRecord<T>>
