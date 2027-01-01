"use client"

import { useCallback } from "react"
import { useList } from "@/components/form/use-list"
import { lookUpCode } from "@/components/form/voucher-field"
import { allPages } from "@/lib/all-pages"
import { getListDiscounts } from "@/lib/service"
import type { DiscountCodeDto, DiscountDto, ResourceDto } from "@/lib/service/HsService"
import { roomDiscounts, typedNote } from "./discount-lookup"

const loadDiscounts = async () => ({
  results: await allPages<DiscountDto>((page) => getListDiscounts({ ...page, sort: "ASC", kind: "resource_rate", status: "active" })),
})

/** The discounts for a room, and what the code is that the customer typed on the website. */
export function useBookingDiscounts(room: ResourceDto | undefined, typed: string | null) {
  const list = useList<DiscountDto>(loadDiscounts)
  const loadCode = useCallback(async () => ({ results: [await lookUpCode(typed!)] }), [typed])
  const codes = useList<DiscountCodeDto>(typed ? loadCode : null)
  const answer = codes.items?.[0]

  const note = () => {
    if (!typed) return null
    if (codes.failed) return `They typed ${typed}, which could not be checked. Close this and open it again to use it.`
    return answer && room ? typedNote(typed, answer, room) : null
  }

  return {
    offered: room ? roomDiscounts(list.items ?? [], room) : [],
    loading: !list.items && !list.failed,
    failed: list.failed,
    /** About the typed code; undefined until it is there. */
    answer,
    readingCode: Boolean(typed) && !answer && !codes.failed,
    note: note(),
  }
}
