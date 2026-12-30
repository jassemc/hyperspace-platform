"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { InvoiceDto } from "@/lib/service/HsService"
import { DiscardDraftAlert, IssueDraftAlert } from "../draft-invoice-alerts"

/** On a draft: give it its number, or throw it away. */
export function DraftButtons({ draft }: Readonly<{ draft: Pick<InvoiceDto, "id" | "autoRenewal"> }>) {
  const router = useRouter()
  const [open, setOpen] = useState<"issue" | "discard" | null>(null)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen("discard")}>
        <Trash2 className="mr-2 h-4 w-4" />
        Discard draft
      </Button>
      <Button onClick={() => setOpen("issue")}>
        <FileCheck className="mr-2 h-4 w-4" />
        Issue invoice
      </Button>
      <IssueDraftAlert draft={draft} open={open === "issue"} onOpenChange={(next) => setOpen(next ? "issue" : null)} />
      <DiscardDraftAlert
        draft={draft}
        open={open === "discard"}
        onOpenChange={(next) => setOpen(next ? "discard" : null)}
        onDone={() => router.push("/billing/invoices")}
      />
    </>
  )
}
