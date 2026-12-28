"use client"

import { useState } from "react"
import { Edit, Trash2 } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { CreditTransactionDto } from "@/lib/service/HsService"
import { formatEnumLabel } from "@/lib/format"
import { DeleteCreditAlert } from "./delete-credit-button"

export function CreditRowMenu({ credit, onEdit }: Readonly<{ credit: CreditTransactionDto; onEdit: () => void }>) {
  const [deleting, setDeleting] = useState(false)
  const label = `${credit.delta} ${formatEnumLabel(credit.creditType)}`

  return (
    <>
      <RecordMenu label={label}>
        <DropdownMenuItem onSelect={onEdit}>
          <Edit />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
          <Trash2 />
          Delete
        </DropdownMenuItem>
      </RecordMenu>
      <DeleteCreditAlert creditId={credit.id} creditLabel={label} open={deleting} onOpenChange={setDeleting} />
    </>
  )
}
