"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { PanelPending } from "@/components/beside/panel-sheet"
import type { AddressRecord } from "@/components/beside/use-address-record"
import { isCardOpen, toggleCard } from "./open-cards"

/** Which cards of a list are open. The last one is named in the address, so it can be linked. */
export function useOpenCards<T extends { id: string }>(selected: AddressRecord<T>, noun: string) {
  const [others, setOthers] = useState<string[]>([])
  const cards = { others, address: selected.id }
  const clicked = useRef<string | null>(null)

  const toggle = (id: string) => {
    const next = toggleCard(cards, id)
    clicked.current = next.address
    setOthers(next.others)
    if (next.address !== selected.id) selected.select(next.address)
  }

  // A card opened by a link or the search may be far down the list.
  const { id: addressId, record } = selected
  const shown = Boolean(record)
  useEffect(() => {
    if (!addressId || !shown || addressId === clicked.current) return
    clicked.current = addressId
    const button = document.querySelector<HTMLElement>(`[data-card="${addressId}"]`)
    button?.closest("article")?.scrollIntoView({ block: "nearest" })
    button?.focus({ preventScroll: true })
  }, [addressId, shown])

  return {
    /** What a card needs to open, and whether it is being read again. */
    cardProps: (id: string) => ({
      open: isCardOpen(cards, id),
      onToggle: () => toggle(id),
      busy: id === addressId && selected.checking,
    }),
    /** The card named in the address when it is not among these rows, to go on top of them. */
    pinned: (rows: T[] | null, card: (row: T) => ReactNode): ReactNode => {
      if (!addressId || rows?.some(({ id }) => id === addressId)) return null
      if (record) return card(record)
      return <PanelPending noun={noun} failed={record === null} inSheet={false} onClose={() => selected.select(null)} />
    },
  }
}
