"use client"

import { useState } from "react"
import { planRows } from "@/app/space/plan/plan-rows"
import { AddList } from "@/components/form/add-list"
import { listMessage } from "@/components/form/form-section"
import type { PlanDto } from "@/lib/service/HsService"
import type { RoomChoice } from "./room-form-place"
import { splitPlans } from "./room-form-sections"

/** The plans a room is sold with, as its card lists them, and under that the others to add. */
export function RoomFormPlans({
  typeName,
  listed,
  failed,
  sameType,
  savedIds,
  leftover,
  partOf,
  picked,
  onChange,
}: Readonly<{
  typeName: string
  /** The plans still sold; null while they load. */
  listed: PlanDto[] | null
  failed: boolean
  /** The rooms of this type, whose plans are offered first. Null when they could not be loaded, undefined until they are. */
  sameType: RoomChoice[] | null | undefined
  savedIds: string[]
  /** The type is not sold through plans, but the room is. */
  leftover: boolean
  /** Said first when it goes with the room around it, so plans are rarely wanted. */
  partOf: string | null
  picked: string[]
  onChange: (picked: string[]) => void
}>) {
  const [showAll, setShowAll] = useState(false)

  const { usual, other } = splitPlans(listed ?? [], sameType ?? null)
  const offered = leftover ? (listed ?? []).filter(({ id }) => savedIds.includes(id)) : showAll ? [...usual, ...other] : usual
  const notPicked = ({ id }: PlanDto) => !picked.includes(id)
  // Not before it is known which ones go with the type: the list would change under the pointer.
  const others = sameType === undefined ? [] : offered.filter(notPicked)
  const more = leftover || showAll || sameType === undefined ? 0 : other.filter(notPicked).length
  // Archived plans are refused, so they go with the next save.
  const gone = listed ? picked.filter((id) => !listed.some((plan) => plan.id === id)).length : 0
  // Without the list there are no names, but what was chosen can still be taken off.
  const nameless = !listed && failed ? picked.map((id) => ({ id, title: "A plan chosen before" })) : []
  const chosen = [...planRows((listed ?? []).filter(({ id }) => picked.includes(id))), ...nameless]

  return (
    <AddList
      title="Sold with these plans"
      hint={
        leftover
          ? `${typeName} is not sold through plans. These stay, and the website still shows them, until you take them off.`
          : (partOf ?? "The website shows it with these plans, and you can give it to someone who has one. Nothing is given out by itself.")
      }
      failed={failed}
      message={listMessage({
        failed,
        loading: listed === null,
        empty: chosen.length === 0 && (listed?.length === 0 ? "There are no plans yet. Add them under Billing." : "None yet."),
        keeps: nameless.length > 0,
      })}
      note={
        gone > 0 &&
        `${gone === 1 ? "1 plan it had is" : `${gone} plans it had are`} no longer sold. Saving takes ${gone === 1 ? "it" : "them"} off.`
      }
      addTitle="Add a plan"
      addHint={
        more > 0 &&
        (others.length > 0
          ? `The plans other rooms of the type ${typeName} have.`
          : `It has every plan that other rooms of the type ${typeName} have.`)
      }
      findLabel="Find a plan"
      otherName="Other plans"
      chosen={chosen}
      offered={planRows(others)}
      more={more > 0 ? { label: `Show ${more} other ${more === 1 ? "plan" : "plans"}`, onShow: () => setShowAll(true) } : null}
      onAdd={(id) => onChange([...picked, id])}
      onRemove={(id) => onChange(picked.filter((other) => other !== id))}
    />
  )
}
