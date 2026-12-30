"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Ticket } from "lucide-react"
import { Button } from "@/components/ui/button"

const SellPassForm = dynamic(() => import("./sell-pass-form").then((m) => m.SellPassForm))

/** `main` where selling is what the page is for. */
export function SellPassButton({
  main = false,
  defaultMemberId,
  defaultMemberName,
}: Readonly<{ main?: boolean; defaultMemberId?: string; defaultMemberName?: string }>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={main ? "default" : "outline"} size="touch" onClick={() => setOpen(true)}>
        <Ticket />
        Sell a pass
      </Button>
      {open && <SellPassForm onClose={() => setOpen(false)} defaultMemberId={defaultMemberId} defaultMemberName={defaultMemberName} />}
    </>
  )
}
