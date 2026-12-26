"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AddOpportunityForm } from "./add-opportunity-form"

export function AddOpportunityButton() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        New opportunity
      </Button>
      {isOpen && <AddOpportunityForm isOpen onClose={() => setIsOpen(false)} />}
    </>
  )
}
