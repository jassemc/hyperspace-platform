"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { MembershipFormDialog } from "./membership-form-dialog"

export function AddMembershipButton({
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
}: Readonly<{ defaultMemberId?: string; defaultCompanyId?: string; defaultCustomerName?: string }> = {}) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDialogOpen(true)}>
        <Plus />
        New membership
      </Button>
      {isDialogOpen && (
        <MembershipFormDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          defaultMemberId={defaultMemberId}
          defaultCompanyId={defaultCompanyId}
          defaultCustomerName={defaultCustomerName}
        />
      )}
    </>
  )
}
