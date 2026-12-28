"use client"

import { useState, type ReactNode } from "react"
import { PanelPending, PanelSheet } from "./panel-sheet"
import type { AddressRecord } from "./use-address-record"
import { useWideScreen } from "./use-wide-screen"

/** What a panel is told about where it is shown. */
export interface PanelPlace {
  /** A sheet traps focus, names itself and brings its own close button. */
  inSheet: boolean
  /** Opened by a click on this page, so reading goes on here. */
  focusOnOpen: boolean
  /** Being read again after the list changed. */
  checking: boolean
  onClose: () => void
}

/**
 * The open record at the side of the list, or in a sheet over it where there is
 * no room. What opens it carries `data-opens` with its id, so focus can go back.
 */
export function useBeside<T extends { id: string }>({
  selected,
  noun,
  render,
}: Readonly<{
  selected: AddressRecord<T>
  /** What one record is called, e.g. "booking". */
  noun: string
  render: (record: T, place: PanelPlace) => ReactNode
}>) {
  const wide = useWideScreen()
  const { id, record } = selected
  // A record opened from here or from the search takes the focus; one the
  // page was loaded with does not.
  const [loadedWith] = useState(id)
  const [clicked, setClicked] = useState<string | null>(null)

  const open = (next: string) => {
    setClicked(next)
    selected.select(next)
  }

  const close = () => {
    selected.select(null)
    setClicked(null)
    requestAnimationFrame(() => {
      const openers = document.querySelectorAll<HTMLElement>(`[data-opens="${id}"]`)
      // The one for the other screen size is on the page too, but hidden.
      Array.from(openers).find((opener) => opener.offsetParent)?.focus()
    })
  }

  const inSheet = wide === false
  const panel = record ? (
    render(record, {
      inSheet,
      focusOnOpen: clicked === record.id || record.id !== loadedWith,
      checking: selected.checking,
      onClose: close,
    })
  ) : (
    <PanelPending noun={noun} failed={record === null} inSheet={inSheet} onClose={close} />
  )

  return {
    open,
    aside:
      id && wide ? (
        <aside
          aria-label={noun.charAt(0).toUpperCase() + noun.slice(1)}
          className="sticky top-4 max-h-[calc(100dvh-2rem)] w-96 shrink-0 overflow-y-auto pr-4"
        >
          {panel}
        </aside>
      ) : undefined,
    sheet: id && inSheet && (
      <PanelSheet noun={noun} state={record ? "ready" : record === null ? "failed" : "loading"} onClose={close}>
        {panel}
      </PanelSheet>
    ),
  }
}
