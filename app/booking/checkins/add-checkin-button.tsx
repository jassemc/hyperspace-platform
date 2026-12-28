"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AddCheckinForm } from "./add-checkin-form"

export function AddCheckinButton({
  defaultMemberId,
  defaultMemberName,
}: Readonly<{ defaultMemberId?: string; defaultMemberName?: string }> = {}) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        Check in
      </Button>
      {isDrawerOpen && (
        <AddCheckinForm
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          defaultMemberId={defaultMemberId}
          defaultMemberName={defaultMemberName}
        />
      )}
    </>
  )
}
