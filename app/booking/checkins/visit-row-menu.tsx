"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Clock, Trash2, UserPen } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { CheckinDto } from "@/lib/service/HsService"
import { DeleteVisitAlert } from "./delete-visit-alert"

const CorrectTimesForm = dynamic(() => import("./correct-times-form").then((m) => m.CorrectTimesForm))
const ChangePersonForm = dynamic(() => import("./change-person-form").then((m) => m.ChangePersonForm))

/** The "⋯" of a visit that was entered wrong. */
export function VisitRowMenu({ visit, timeZone }: Readonly<{ visit: CheckinDto; timeZone: string }>) {
  const [open, setOpen] = useState<"times" | "person" | "delete" | null>(null)
  const close = () => setOpen(null)
  const memberName = visit.member?.fullName || "this person"

  return (
    <>
      <RecordMenu label={`the visit of ${memberName}`}>
        <DropdownMenuItem onSelect={() => setOpen("times")}>
          <Clock />
          Correct times
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen("person")}>
          <UserPen />
          Change the person
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setOpen("delete")}>
          <Trash2 />
          Delete visit
        </DropdownMenuItem>
      </RecordMenu>
      {open === "times" && <CorrectTimesForm visit={{ ...visit, memberName }} timeZone={timeZone} onClose={close} />}
      {open === "person" && <ChangePersonForm visit={visit} memberName={memberName} onClose={close} />}
      <DeleteVisitAlert id={visit.id} memberName={memberName} open={open === "delete"} onClose={close} />
    </>
  )
}
