"use client"

import { useEffect, useState } from "react"
import { CheckField } from "@/components/form/fields"
import { Notice } from "@/components/form/notice"
import { formatDate } from "@/lib/format"
import { getSeats, getVisitHistory } from "@/lib/service"
import type { SeatsDto, VisitHistoryDto } from "@/lib/service/HsService"
import { fullNow } from "./seats"

/** Undefined while it loads, null when it could not be read. */
function useAnswer<T>(key: string | null, load: () => Promise<T>): T | null | undefined {
  const [answer, setAnswer] = useState<{ key: string; value: T | null } | null>(null)
  useEffect(() => {
    if (!key) return
    let cancelled = false
    load()
      .catch((error) => {
        console.error("Failed to load a hint for the form", error)
        return null
      })
      .then((value) => !cancelled && setAnswer({ key, value }))
    return () => {
      cancelled = true
    }
    // `key` stands for everything `load` reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return answer && answer.key === key ? answer.value : undefined
}

export const useVisitHistory = (memberId: string | undefined) =>
  useAnswer<VisitHistoryDto>(memberId ?? null, () => getVisitHistory({ memberId: memberId ?? "" }))

/** `day` is the first day somebody would come. */
export const useSeats = (day: string, locationId?: string) =>
  useAnswer<SeatsDto>(day && `${day} ${locationId ?? ""}`, () => getSeats({ from: day, locationId: locationId || undefined }))

const times = (count: number) => (count === 1 ? "once" : count === 2 ? "twice" : `${count} times`)

/** How often they came for free. A second trial day has to be ticked. */
export function FreeVisits({
  history,
  trial,
  again,
  onAgain,
}: Readonly<{
  history: VisitHistoryDto | null | undefined
  trial: boolean
  again: boolean
  onAgain: (again: boolean) => void
}>) {
  if (history === undefined) return null
  if (history === null) return <Notice>Their earlier visits could not be checked.</Notice>
  const { visitorVisits, trialDays, lastTrialAt } = history
  const came = [
    visitorVisits > 0 && `${times(visitorVisits)} as a visitor`,
    trialDays > 0 && `${times(trialDays)} on a trial day, last on ${formatDate(lastTrialAt)}`,
  ].filter(Boolean)
  const said = came.length > 0 ? `They came ${came.join(" and ")}.` : "They have not come for free before."

  if (!trial || trialDays === 0) return <Notice warn={false}>{said}</Notice>
  return (
    <div className="space-y-3">
      <Notice>{said} One trial day per person is the rule.</Notice>
      <CheckField checked={again} onChange={(event) => onAgain(event.target.checked)}>
        Give them another trial day
      </CheckField>
    </div>
  )
}

/** Said when every seat of the open space is taken right now. */
export function FullNow({ seats }: Readonly<{ seats: SeatsDto | null | undefined }>) {
  const text = seats && fullNow(seats)
  return text ? <Notice>{text} You can still check them in.</Notice> : null
}
