"use client"

import { useState } from "react"

/** The one form of a set up page: open for a new record, for one that is there, or closed. */
export function useEditing<T extends { id: string }>() {
  const [target, setTarget] = useState<T | "new" | null>(null)
  return {
    add: () => setTarget("new"),
    edit: (record: T) => setTarget(record),
    form: {
      isOpen: target !== null,
      onClose: () => setTarget(null),
    },
    editing: target === "new" ? null : target,
  }
}
