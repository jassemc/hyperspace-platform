"use client"

import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Plus, X } from "lucide-react"
import { matches } from "@/components/setup/find"
import { Button } from "@/components/ui/button"
import { formatPriceHt } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { planTiles } from "./card-facts"
import { FindField, FormSection, focusRing, listMessage, SHORT } from "./room-form-parts"
import type { RoomChoice } from "./room-form-place"
import { splitPlans } from "./room-form-sections"

/** How often it is paid, and whether visitors can choose it themselves. */
const noteOf = (plan: PlanDto) => [planTiles([plan])[0].note, plan.hidden && "hidden from the website"].filter(Boolean).join(", ")

/** The plans by category, those without one last, the cheapest first. */
function byCategory(plans: PlanDto[]) {
  const names = [...new Set(plans.map(({ category }) => category?.name))].toSorted((a, b) => Number(!a) - Number(!b))
  return names.map((name) => ({
    name,
    plans: plans.filter(({ category }) => category?.name === name).toSorted((a, b) => a.priceHt - b.priceHt),
  }))
}

function PlanText({ plan }: Readonly<{ plan: PlanDto }>) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-bold wrap-anywhere">{plan.name}</span>
        <span className="block text-sm text-muted-foreground">{noteOf(plan)}</span>
      </span>
      <span className="shrink-0 font-extrabold tabular-nums">{formatPriceHt(plan.priceHt)} HT</span>
    </>
  )
}

/** The plans a room is sold with, as its card lists them, and under that the others to add. */
export function RoomFormPlans({
  typeName,
  listed,
  failed,
  sameType,
  savedIds,
  leftover,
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
  picked: string[]
  onChange: (picked: string[]) => void
}>) {
  const [typed, setTyped] = useState("")
  const [showAll, setShowAll] = useState(false)
  const section = useRef<HTMLDivElement>(null)

  const chosen = byCategory((listed ?? []).filter(({ id }) => picked.includes(id))).flatMap(({ plans }) => plans)
  const { usual, other } = splitPlans(listed ?? [], sameType ?? null)
  const offered = leftover ? (listed ?? []).filter(({ id }) => savedIds.includes(id)) : showAll ? [...usual, ...other] : usual
  const notPicked = ({ id }: PlanDto) => !picked.includes(id)
  // Not before it is known which ones go with the type: the list would change under the pointer.
  const others = sameType === undefined ? [] : offered.filter(notPicked)
  const more = leftover || showAll || sameType === undefined ? 0 : other.filter(notPicked).length
  const found = byCategory(others.filter(({ name, category }) => matches(`${name} ${category?.name ?? ""}`, typed)))
  // Archived plans are refused, so they go with the next save.
  const gone = listed ? picked.filter((id) => !listed.some((plan) => plan.id === id)).length : 0
  // Without the list there are no names, but what was chosen can still be taken off.
  const nameless = listed ? [] : failed ? picked : []

  /** The button that was used moves to the other list, so the one that takes its place gets the focus. */
  const change = (next: string[], list: "chosen" | "others", index: number) => {
    flushSync(() => onChange(next))
    const buttons = section.current?.querySelectorAll<HTMLElement>(`[data-list=${list}]`) ?? []
    const target = buttons[Math.min(index, buttons.length - 1)] ?? section.current?.querySelector<HTMLElement>("[data-list]")
    target?.focus()
  }
  const add = (plan: PlanDto, index: number) => change([...picked, plan.id], "others", index)
  const takeOff = (id: string, index: number) => change(picked.filter((other) => other !== id), "chosen", index)
  const removeButton = (id: string, name: string, index: number) => (
    <Button type="button" variant="ghost" size="icon" data-list="chosen" aria-label={`Take off ${name}`} onClick={() => takeOff(id, index)} className="size-11 shrink-0">
      <X aria-hidden="true" />
    </Button>
  )
  const order = found.flatMap(({ plans }) => plans)
  const [first] = order

  return (
    <div ref={section} className="space-y-7">
      <FormSection
        title="Sold with these plans"
        hint={
          leftover
            ? `${typeName} is not sold through plans. These stay, and the website still shows them, until you take them off.`
            : "The website shows it with these plans, and you can give it to someone who has one. Nothing is given out by itself."
        }
        failed={failed}
        message={listMessage({
          failed,
          loading: listed === null,
          empty: chosen.length === 0 && (listed?.length === 0 ? "There are no plans yet. Add them under Billing." : "None yet."),
          keeps: nameless.length > 0,
        })}
      >
        {chosen.length + nameless.length > 0 && (
          <ul className="-mx-2 mt-2">
            {chosen.map((plan, at) => (
              <li key={plan.id} className="flex min-h-14 items-center gap-3 border-b px-2 py-1.5">
                <PlanText plan={plan} />
                {removeButton(plan.id, plan.name, at)}
              </li>
            ))}
            {nameless.map((id, at) => (
              <li key={id} className="flex min-h-14 items-center justify-between gap-3 border-b px-2 py-1.5">
                A plan chosen before
                {removeButton(id, "a plan chosen before", at)}
              </li>
            ))}
          </ul>
        )}
        {gone > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            {gone === 1 ? "1 plan it had is" : `${gone} plans it had are`} no longer sold. Saving takes {gone === 1 ? "it" : "them"} off.
          </p>
        )}
      </FormSection>

      {others.length + more > 0 && (
        <FormSection
          title="Add a plan"
          hint={
            more > 0 &&
            (others.length > 0
              ? `The plans other rooms of the type ${typeName} have.`
              : `It has every plan that other rooms of the type ${typeName} have.`)
          }
        >
          {others.length > SHORT && (
            <FindField
              label="Find a plan"
              value={typed}
              onChange={setTyped}
              onEnter={() => {
                if (!first) return
                setTyped("")
                onChange([...picked, first.id])
              }}
            />
          )}
          {others.length > 0 && found.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
          {found.map(({ name, plans }) => (
            <div key={name ?? ""} role="group" aria-label={name ?? "Other plans"} className="-mx-2 mt-4">
              {(name || found.length > 1) && <p aria-hidden="true" className="px-2 text-sm text-muted-foreground">{name ?? "Other plans"}</p>}
              {plans.map((plan) => (
                <button
                    key={plan.id}
                    type="button"
                    data-list="others"
                    onClick={() => add(plan, order.indexOf(plan))}
                    className={cn("flex min-h-14 w-full cursor-pointer items-center gap-3 border-b px-2 py-1.5 text-left transition-colors hover:bg-accent", focusRing)}
                  >
                    <span className="sr-only">Add </span>
                    <PlanText plan={plan} />
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center text-primary">
                      <Plus className="size-5" />
                    </span>
                  </button>
              ))}
            </div>
          ))}
          {more > 0 && (
            <Button
              type="button"
              variant="outline"
              size="touch"
              className="mt-4"
              onClick={() => {
                flushSync(() => setShowAll(true))
                section.current?.querySelector<HTMLElement>("[data-list=others]")?.focus()
              }}
            >
              Show {more} other {more === 1 ? "plan" : "plans"}
            </Button>
          )}
        </FormSection>
      )}
    </div>
  )
}
