"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AddChargeForm } from "./add-charge-form"

export function AddChargeButton({
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
}: Readonly<{ defaultMemberId?: string; defaultCompanyId?: string; defaultCustomerName?: string }> = {}) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        New charge
      </Button>
      {isDrawerOpen && (
        <AddChargeForm
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          defaultMemberId={defaultMemberId}
          defaultCompanyId={defaultCompanyId}
          defaultCustomerName={defaultCustomerName}
        />
      )}
    </>
  )
}
