"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AddInvoiceForm } from "./add-invoice-form"

export function AddInvoiceButton({
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
  startsOn = "invoice",
}: Readonly<{
  defaultMemberId?: string
  defaultCompanyId?: string
  defaultCustomerName?: string
  /** The document the form opens on. Staff can still choose the other one. */
  startsOn?: "invoice" | "ticket"
}> = {}) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        {startsOn === "ticket" ? "New receipt" : "New invoice"}
      </Button>
      {isDrawerOpen && (
        <AddInvoiceForm
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          defaultMemberId={defaultMemberId}
          defaultCompanyId={defaultCompanyId}
          defaultCustomerName={defaultCustomerName}
          startsOn={startsOn}
        />
      )}
    </>
  )
}
