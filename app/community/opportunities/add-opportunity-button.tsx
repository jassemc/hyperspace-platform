"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AddOpportunityForm } from "./add-opportunity-form"

export function AddOpportunityButton() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsOpen(true)}>
        <Plus />
        New opportunity
      </Button>
      {isOpen && <AddOpportunityForm isOpen onClose={() => setIsOpen(false)} />}
    </>
  )
}
