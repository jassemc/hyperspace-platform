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
import { checkOutAction, correctVisitAction } from "./actions"
import { leavingNote, type LeavingTerms } from "./leaving"
import { VISIT_TIMES, visitInstant, visitProblem } from "./visit-window"

const PROBLEMS: Record<string, string> = {
  already_checked_out: "They are already checked out. Close this and look at their visit.",
  checkin_still_open: "They are still checked in. Check them out instead.",
  checkout_before_checkin: "They cannot leave before they arrived.",
  checkout_in_future: "This is in the future.",
}

export interface Visit {
  id: string
  memberName: string
  checkedInAt: string
  /** Set when the visit is over and its time is corrected. */
  checkedOutAt?: string | null
}

/** When somebody left, and what that costs them. Mount it only while open. */
export function LeavingForm({ visit, terms, onClose }: Readonly<{ visit: Visit; terms: LeavingTerms; onClose: () => void }>) {
  const { timeZone } = terms
  const over = Boolean(visit.checkedOutAt)
  const [now] = useState(() => toWallClock(new Date().toISOString(), timeZone))
  const from = toWallClock(visit.checkedInAt, timeZone)
  const [left, setLeft] = useState(() => (visit.checkedOutAt ? toWallClock(visit.checkedOutAt, timeZone) : now))
  const { save, pending, error } = useFormSave<ActionState>({
    action: over ? correctVisitAction : checkOutAction,
    done: over ? `The visit of ${visit.memberName} is corrected` : `${visit.memberName} checked out`,
    problems: PROBLEMS,
    fallback: "The time could not be saved.",
    onClose,
  })
  const instant = visitInstant(left, timeZone)
  const wrong = left > now ? "This is in the future." : visitProblem({ from, to: left }, now)?.to
  const note = left && !wrong ? leavingNote(terms, new Date(instant)) : null

  return (
    <FormDialog
      small
      title={over ? "Correct the time" : `Check out ${visit.memberName}`}
      description={
        over
          ? `When ${visit.memberName} left. Their half-day credits follow the new time.`
          : "If they left earlier, or a short overrun should not count, change the time first."
      }
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={over ? "Save the time" : "Check out"} pending={pending} missing={wrong ?? (left ? null : "Choose when they left.")} error={error} />}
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
