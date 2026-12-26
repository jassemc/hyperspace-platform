"use client"

import { useEffect, useState } from "react"
import { getListResourceTypes } from "@/lib/service"
import type { ResourceTypeDto } from "@/lib/service/HsService"

/** Null while loading; an empty list with `failed` when they could not be read. */
export function useResourceTypes() {
  const [types, setTypes] = useState<ResourceTypeDto[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" })
      .then((page) => !cancelled && setTypes((page.results ?? []) as ResourceTypeDto[]))
      .catch((error) => {
        console.error("Failed to load the kinds of room", error)
        if (cancelled) return
        setTypes([])
        setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])
  return { types, failed }
}
