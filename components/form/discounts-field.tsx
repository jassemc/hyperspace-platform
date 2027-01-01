"use client"

import type { ComponentProps, ReactNode } from "react"
import { formatDiscountValue, lastsWords } from "@/app/billing/discounts/discount-meta"
import { businessToday } from "@/lib/format"
import type { DiscountDto, VoucherDto } from "@/lib/service/HsService"
import { AddList, type AddRow } from "./add-list"
import { chosenId, chosenTerms, givenDiscounts, type ChosenDiscount, type ChosenTerms } from "./chosen-discounts"
import { DayField } from "./fields"
import { VoucherField } from "./voucher-field"

export type { ChosenDiscount }

function discountRow(discount: Omit<ChosenTerms, "discountId" | "voucherCode"> & { id: string }, once: boolean): AddRow {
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

/** A voucher by what it gives, as its code says nothing to staff. */
export function voucherRow(voucher: VoucherDto, once: boolean) {
  const value = formatDiscountValue(voucher)
  return {
    id: voucher.id,
    title: voucher.percentOff == null ? value : `${value} off`,
    detail: `Voucher ${voucher.code}, ${voucher.discountCode}, ${once ? "once" : lastsWords(voucher)}`,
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
  code = null,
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
  /** Takes a typed code too. */
  code?: Omit<ComponentProps<typeof VoucherField>, "kind"> | null
}>) {
  const today = businessToday()
  const setLastDay = (id: string, lastDay: string) => onChange(value.map((one) => (chosenId(one) === id ? { ...one, lastDay } : one)))

  const chosen = value.flatMap((one): AddRow[] => {
    const id = chosenId(one)
    const terms = chosenTerms(one, offered)
    if (!terms) return []
    const goesOn = !terms.freeCount && !terms.durationCycles && !(once && terms.kind === "plan")
    return [
      {
        ...("voucher" in one ? voucherRow(one.voucher, once) : discountRow({ id, ...terms }, once)),
        below: goesOn && (
          <DayField
            label="Last day, if it has one"
            name={`lastDay-${id}`}
            value={one.lastDay}
            onChange={(day) => setLastDay(id, day)}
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
        offered={offered.filter(({ id }) => !value.some((one) => chosenId(one) === id)).map((discount) => discountRow(discount, once))}
        onAdd={(discountId) => onChange([...value, { discountId, lastDay: "" }])}
        onRemove={(id) => onChange(value.filter((one) => chosenId(one) !== id))}
      />
      {code && <VoucherField kind="plan" {...code} />}
    </>
  )
}
