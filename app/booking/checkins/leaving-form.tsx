"use client"

import { useState } from "react"
import { Field } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { Notice } from "@/components/form/notice"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { DateTimeField } from "@/components/pickers/date-time-field"
import type { ActionState } from "@/lib/action-state"
import { toWallClock } from "@/lib/slots"
import { checkOutAction } from "./actions"
import { leavingNote, type LeavingTerms } from "./leaving"
import { VISIT_PROBLEMS } from "./visit-problems"
import { VISIT_TIMES, visitInstant, visitProblem } from "./visit-window"

export interface Visit {
  id: string
  memberName: string
  checkedInAt: string
}

/** When somebody left, and what that costs them. Mount it only while open. */
export function LeavingForm({ visit, terms, onClose }: Readonly<{ visit: Visit; terms: LeavingTerms; onClose: () => void }>) {
  const { timeZone } = terms
  const [now] = useState(() => toWallClock(new Date().toISOString(), timeZone))
  const from = toWallClock(visit.checkedInAt, timeZone)
  const [left, setLeft] = useState(now)
  const { save, pending, error } = useFormSave<ActionState>({
    action: checkOutAction,
    done: `${visit.memberName} checked out`,
    problems: VISIT_PROBLEMS,
    fallback: "The time could not be saved.",
    onClose,
  })
  const instant = visitInstant(left, timeZone)
  const wrong = left > now ? "This is in the future." : visitProblem({ from, to: left }, now)?.to
  const note = left && !wrong ? leavingNote(terms, new Date(instant)) : null

  return (
    <FormDialog
      small
      title={`Check out ${visit.memberName}`}
      description="If they left earlier, or a short overrun should not count, change the time first."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Check out" pending={pending} missing={wrong ?? (left ? null : "Choose when they left.")} error={error} />}
    >
      <input type="hidden" name="id" value={visit.id} />
      <input type="hidden" name="checkedOutAt" value={instant} />
      <Field id="left" label="Left" problem={wrong} hint={`Arrived ${from.slice(11, 16)}.`}>
        <DateTimeField id="left" label="Left" name="left" value={left} onChange={setLeft} after={from} until={now} today={now.slice(0, 10)} times={VISIT_TIMES} />
      </Field>
      {note && <Notice warn={note.warn}>{note.text}</Notice>}
    </FormDialog>
  )
}
