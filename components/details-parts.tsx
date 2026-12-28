"use client"

import { Copy } from "lucide-react"
import { copyText } from "@/lib/copy-text"

/** An id to copy, for support. */
export function CopyId({ id, label }: Readonly<{ id: string; label?: string }>) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
      title={`Copy ${label ?? "ID"}`}
      onClick={() => copyText(id, label ?? "ID")}
    >
      {id}
      <Copy className="h-3 w-3" />
    </button>
  )
}
