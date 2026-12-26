"use client"

import { useEffect, useState } from "react"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"

/** The bookable rooms: the page's list when it has one, read here otherwise. */
export function useBookingRooms(seed: ResourceDto[] | undefined) {
  const [rooms, setRooms] = useState<ResourceDto[]>(seed ?? [])
  const [failed, setFailed] = useState(false)
  // Whether a list came, not which: a server page hands over a new array on every render.
  const hasSeed = (seed ?? []).length > 0

  useEffect(() => {
    if (hasSeed) return
    let cancelled = false
    getListResources({ limit: 100, offset: 0, sort: "ASC", canBook: true })
      .then((page) => !cancelled && setRooms((page.results ?? []) as ResourceDto[]))
      .catch((error) => {
        console.error("Failed to load resources", error)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [hasSeed])

  return { rooms, failed }
}
