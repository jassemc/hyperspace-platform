"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Ticket } from "lucide-react"
import { Button } from "@/components/ui/button"

const SellPassForm = dynamic(() => import("./sell-pass-form").then((m) => m.SellPassForm))

export function SellPassButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" size="touch" onClick={() => setOpen(true)}>
        <Ticket />
        Sell a pass
      </Button>
      {open && <SellPassForm onClose={() => setOpen(false)} />}
    </>
  )
}
