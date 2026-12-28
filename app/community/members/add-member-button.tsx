"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { MemberFormDialog } from "./member-form-dialog"

export function AddMemberButton() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        New member
      </Button>
      {isDrawerOpen && (
        <MemberFormDialog
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}
    </>
  )
}
