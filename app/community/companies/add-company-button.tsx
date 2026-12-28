"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { CompanyFormDialog } from "./company-form-dialog"

export function AddCompanyButton() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        New company
      </Button>
      {isDrawerOpen && (
        <CompanyFormDialog
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}
    </>
  )
}
