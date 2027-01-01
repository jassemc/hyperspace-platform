"use server"

import { loadOrNull } from "@/lib/auth/load-or-null"
import { FORM_READS } from "./form-reads"

export interface Ask {
  name: string
  args: unknown[]
}

/** The lists asked for, all loaded at the same time. Null for one that could not be loaded. */
export async function readListsAction(asks: Ask[]): Promise<(unknown[] | null)[]> {
  return Promise.all(
    asks.map(({ name, args }) => {
      if (!Object.hasOwn(FORM_READS, name)) return null
      const read = FORM_READS[name as keyof typeof FORM_READS] as (...args: unknown[]) => Promise<unknown[] | null>
      return loadOrNull(name, read(...args))
    }),
  )
}
