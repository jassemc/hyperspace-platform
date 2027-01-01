"use client"

import { readList } from "@/components/form/read-list"
import { useList } from "@/components/form/use-list"
import type { ResourceTypeDto } from "@/lib/service/HsService"

const load = () => readList("resourceTypes")

/** Null while loading; an empty list with `failed` when they could not be read. */
export function useResourceTypes() {
  const { items, failed } = useList<ResourceTypeDto>(load)
  return { types: failed ? [] : items, failed }
}
