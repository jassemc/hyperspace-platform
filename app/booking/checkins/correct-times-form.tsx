"use client"

import { useEffect, useState } from "react"
import { Field } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { Notice } from "@/components/form/notice"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { DateTimeField } from "@/components/pickers/date-time-field"
import { allowedTimes } from "@/components/pickers/day-time"
import { TimePicker } from "@/components/pickers/time-picker"
import type { ActionState } from "@/lib/action-state"
import { formatDate } from "@/lib/format"
import type { CorrectionTermsDto } from "@/lib/service/HsService"
import { toWallClock } from "@/lib/slots"
import { correctionTermsAction, correctVisitAction } from "./actions"
import { correctionNote } from "./leaving"
import { changedTimes, VISIT_PROBLEMS } from "./visit-problems"
import { VISIT_TIMES, visitInstant, visitProblem } from "./visit-window"

export interface SavedVisit {
  id: string
  memberName: string
  checkedInAt: string
  checkedOutAt?: string | null
}

/** When somebody really came, and when they left. Mount it only while open. */
export function CorrectTimesForm({ visit, timeZone, onClose }: Readonly<{ visit: SavedVisit; timeZone: string; onClose: () => void }>) {
  const [now] = useState(() => toWallClock(new Date().toISOString(), timeZone))
  const was = {
    from: toWallClock(visit.checkedInAt, timeZone),
    to: visit.checkedOutAt ? toWallClock(visit.checkedOutAt, timeZone) : "",
  }
  const day = was.from.slice(0, 10)
  const [from, setFrom] = useState(was.from)
  const [to, setTo] = useState(was.to)
  const [answer, setAnswer] = useState<{ asked: string; terms: CorrectionTermsDto | null } | null>(null)
  const { save, pending, error } = useFormSave<ActionState>({
    action: correctVisitAction,
    done: `The visit of ${visit.memberName} is corrected`,
    problems: VISIT_PROBLEMS,
    fallback: "The times could not be saved.",
    onClose,
  })

  const changed = changedTimes(was, { from, to })
  const wrong = visitProblem({ from, to }, now)
  const wrongEnd = wrong?.to ?? (to > now ? "This is in the future." : null)
  const missing = wrong?.from ?? wrongEnd ?? (Object.keys(changed).length === 0 ? "Change a time first." : null)
  const checkedInAt = visitInstant(changed.from ?? "", timeZone)
  const checkedOutAt = visitInstant(changed.to ?? "", timeZone)
  const asked = missing ? null : `${checkedInAt} ${checkedOutAt}`

  useEffect(() => {
    if (!asked) return
    let cancelled = false
    // Only for the note on credits; the form works without it.
    correctionTermsAction(visit.id, { ...(checkedInAt && { checkedInAt }), ...(checkedOutAt && { checkedOutAt }) })
      .then((terms) => !cancelled && setAnswer({ asked, terms }))
      .catch((failure) => console.error("Failed to read what corrected times cost", failure))
    return () => {
      cancelled = true
    }
  }, [visit.id, asked, checkedInAt, checkedOutAt])

  // An answer about other times than the ones shown says nothing.
  const note = answer?.terms && answer.asked === asked ? correctionNote(answer.terms) : null

  return (
    <FormDialog
      small
      title="Correct the times"
      description={`When ${visit.memberName} came${visit.checkedOutAt ? " and left" : ""}. Half-day credits follow the new times.`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Save the times" pending={pending} missing={missing} error={error} />}
    >
      <input type="hidden" name="id" value={visit.id} />
      <input type="hidden" name="checkedInAt" value={checkedInAt} />
      <input type="hidden" name="checkedOutAt" value={checkedOutAt} />
      <div className="grid content-start gap-2">
        <p className="text-base font-medium">Arrived</p>
        <div className="flex items-center justify-between gap-3">
          <p>{formatDate(`${day}T12:00:00Z`)}</p>
          <TimePicker label="Arrived, time" value={from.slice(11, 16)} times={allowedTimes(VISIT_TIMES, day, { until: now })} onChange={(time) => setFrom(`${day}T${time}`)} />
        </div>
        {wrong?.from ? (
          <p role="alert" className="text-sm font-semibold text-destructive">{wrong.from}</p>
        ) : (
          <p className="text-sm text-muted-foreground">For another day, delete the visit and enter it again.</p>
        )}
      </div>
      {visit.checkedOutAt && (
        <Field id="left" label="Left" problem={wrongEnd}>
          <DateTimeField id="left" label="Left" name="left" value={to} onChange={setTo} after={from} until={now} today={now.slice(0, 10)} times={VISIT_TIMES} />
        </Field>
      )}
      {note && <Notice warn={note.warn}>{note.text}</Notice>}
    </FormDialog>
  )
}
