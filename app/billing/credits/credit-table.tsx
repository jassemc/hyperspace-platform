"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import type { CreditTransactionDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"
import { EditCreditForm } from "./edit-credit-form"

interface CreditTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: CreditTransactionDto[] | null
  totalCount?: number
  resourceTypeNames?: Record<string, string>
  /** The look of the lists under Operations: status buttons, a frame, blocks on a phone. It has no search. */
  framed?: boolean
}

export function CreditTable({
  data,
  totalCount,
  resourceTypeNames = {},
  framed = false,
}: Readonly<CreditTableProps>) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [editingCredit, setEditingCredit] = useState<CreditTransactionDto | null>(null)

  const handleEdit = (credit: CreditTransactionDto) => {
    setEditingCredit(credit)
    setIsDrawerOpen(true)
  }

  const handleClose = () => {
    setIsDrawerOpen(false)
    setEditingCredit(null)
  }

  const columns = createColumns({ onEdit: handleEdit, resourceTypeNames, framed })

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        totalCount={totalCount}
        serverSearch
        searchPlaceholder="Find a member or company"
        searchElsewhere={framed}
        showStatusTabs={framed}
        statusTabOptions={[
          { value: "grant", label: "Added" },
          { value: "consumption", label: "Used" },
        ]}
        stacked={framed}
        framed={framed}
      />
      <EditCreditForm
        key={editingCredit?.id || "none"}
        isOpen={isDrawerOpen}
        onClose={handleClose}
        editingCredit={editingCredit}
      />
    </>
  )
}
