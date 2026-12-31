"use client"

import { useState } from "react"
import { Edit, Trash2 } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { ChargeDto } from "@/lib/service/HsService"
import { AddChargeForm } from "./add-charge-form"
import { DeleteChargeAlert } from "./delete-charge-alert"

/** For a charge added by hand that is on no issued document. Every other charge is changed through what made it. */
export function ChargeRowMenu({ charge }: Readonly<{ charge: ChargeDto }>) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null)

  return (
    <>
      <RecordMenu label={charge.description}>
        <DropdownMenuItem onSelect={() => setOpen("edit")}>
          <Edit />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setOpen("delete")}>
          <Trash2 />
          Delete
        </DropdownMenuItem>
      </RecordMenu>
      <AddChargeForm charge={charge} isOpen={open === "edit"} onClose={() => setOpen(null)} />
      <DeleteChargeAlert charge={charge} open={open === "delete"} onOpenChange={(next) => setOpen(next ? "delete" : null)} />
    </>
  )
}
