"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AddResourceForm } from "./add-resource-form"

export function AddResourceButton({ startType }: Readonly<{ startType?: { id: string; name: string } }>) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsDrawerOpen(true)}>
        <Plus />
        New {startType?.name ?? "room"}
      </Button>
      {isDrawerOpen && (
        <AddResourceForm
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          startType={startType}
        />
      )}
    </>
  )
}
