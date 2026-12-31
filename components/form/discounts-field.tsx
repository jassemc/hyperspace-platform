"use client"

import type { ReactNode } from "react"
import { formatDiscountValue, lastsWords } from "@/app/billing/discounts/discount-meta"
import { businessToday } from "@/lib/format"
import type { DiscountDto } from "@/lib/service/HsService"
import { AddList, type AddRow } from "./add-list"
import { givenDiscounts, type ChosenDiscount } from "./chosen-discounts"
import { DayField } from "./fields"

export type { ChosenDiscount }

function discountRow(discount: DiscountDto, once: boolean): AddRow {
  const forPlan = discount.kind === "plan"
  const lasts = once ? "once" : lastsWords(discount)
  return {
    id: discount.id,
    title: discount.code,
    detail: `${discount.name}, ${forPlan ? lasts : "on room bookings"}`,
    amount: formatDiscountValue(discount),
    group: forPlan ? "Off the plan" : "Off rooms",
  }
}

/** The discounts given to a membership. Posts them as `discounts`, read by `postedDiscounts`. */
export function DiscountsField({
  offered,
  value,
  onChange,
  message,
  wrong = false,
  title = "Discounts",
  hint,
  firstDay = "",
  once = false,
}: Readonly<{
  /** Those that can be given now. */
  offered: DiscountDto[]
  value: ChosenDiscount[]
  onChange: (next: ChosenDiscount[]) => void
  message: string | null
  /** The message is something to put right. */
  wrong?: boolean
  title?: string
  hint?: ReactNode
  /** When they start to count: no last day comes before it. */
  firstDay?: string
  /** For a plan sold once, whose only bill they reduce. */
  once?: boolean
}>) {
  const today = businessToday()
  const setLastDay = (discountId: string, lastDay: string) =>
    onChange(value.map((one) => (one.discountId === discountId ? { discountId, lastDay } : one)))

  const chosen = value.flatMap(({ discountId, lastDay }): AddRow[] => {
    const discount = offered.find(({ id }) => id === discountId)
    if (!discount) return []
    const goesOn = !discount.freeCount && !discount.durationCycles && !(once && discount.kind === "plan")
    return [
      {
        ...discountRow(discount, once),
        below: goesOn && (
          <DayField
            label="Last day, if it has one"
            name={`lastDay-${discountId}`}
            value={lastDay}
            onChange={(day) => setLastDay(discountId, day)}
            min={firstDay > today ? firstDay : today}
            placeholder="No end"
            clearable
            className="max-w-xs"
          />
        ),
      },
    ]
  })

  return (
    <>
      <input type="hidden" name="discounts" value={JSON.stringify(givenDiscounts(value))} />
      <AddList
        title={title}
        hint={hint}
        message={message}
        failed={wrong}
        addTitle="Add a discount"
        findLabel="Find a discount"
        chosen={chosen}
        offered={offered.filter(({ id }) => !value.some(({ discountId }) => discountId === id)).map((discount) => discountRow(discount, once))}
        onAdd={(discountId) => onChange([...value, { discountId, lastDay: "" }])}
        onRemove={(discountId) => onChange(value.filter((one) => one.discountId !== discountId))}
      />
    </>
  )
}
