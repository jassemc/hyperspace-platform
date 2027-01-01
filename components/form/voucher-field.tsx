"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { problem } from "@/lib/action-state"
import { dayKey, formatCalendarDate } from "@/lib/format"
import { getLookUpDiscountCode } from "@/lib/service"
import type { DiscountCodeDto, DiscountDto, DiscountKind, VoucherDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import type { FoundCode } from "./chosen-discounts"
import { Field } from "./fields"

/** What the API knows about a code, typed in any way. It does not use the voucher. */
export const lookUpCode = (typed: string): Promise<DiscountCodeDto> => getLookUpDiscountCode(encodeURIComponent(typed.trim()))

function voucherProblem({ kind: ofVoucher, usedAt, validUntil }: VoucherDto, reason: DiscountCodeDto["reason"], kind: DiscountKind): string | null {
  if (reason === "used") return usedAt ? `This voucher was used on ${formatCalendarDate(dayKey(usedAt, DEFAULT_TIMEZONE))}.` : "This voucher was used."
  if (reason === "expired") return `This voucher was over on ${formatCalendarDate(validUntil)}.`
  if (reason === "cancelled") return "This voucher was cancelled."
  if (ofVoucher === kind) return null
  return ofVoucher === "resource_rate" ? "This voucher is for a room, not for a membership." : "This voucher is for a membership, not for a room."
}

function discountProblem({ code, kind: ofDiscount, validFrom }: DiscountDto, reason: DiscountCodeDto["reason"], kind: DiscountKind): string | null {
  if (reason === "not_started") return `${code} cannot be given before ${formatCalendarDate(validFrom)}.`
  if (reason) return `${code} cannot be given any more.`
  // A membership can have a discount for rooms too, a booking none for a plan.
  return kind === "resource_rate" && ofDiscount === "plan" ? `${code} is for a membership, not for a room.` : null
}

/** Why a code cannot be used for this kind of sale, or null. */
export function codeProblem({ voucher, discount, reason }: DiscountCodeDto, kind: DiscountKind): string | null {
  if (voucher) return voucherProblem(voucher, reason, kind)
  return discount ? discountProblem(discount, reason, kind) : "This code does not exist."
}

/** What a typed code is, or why it cannot be used. `reusable` are the vouchers that open again with this save. */
export async function findCode(typed: string, kind: DiscountKind, reusable: string[] = []): Promise<FoundCode | { problem: string }> {
  try {
    const answer = await lookUpCode(typed)
    const { voucher, discount, reason } = answer
    const opensAgain = reason === "used" && voucher !== null && reusable.includes(voucher.code)
    const wrong = codeProblem(opensAgain ? { ...answer, reason: null } : answer, kind)
    if (wrong) return { problem: wrong }
    return voucher ? { voucher } : { discount: discount! }
  } catch (error) {
    return { problem: problem(error, "The code could not be checked. Try again.").error! }
  }
}

/** What is read out once a code is looked up: nothing when the form refused it. */
export const addedWords = (found: FoundCode, added: boolean): string =>
  added ? ("voucher" in found ? `Voucher ${found.voucher.code} added.` : `${found.discount.code} added.`) : ""

/** Adds what a typed code stands for: a voucher, or a discount from the list. */
export function VoucherField({
  kind,
  onFound,
  onDiscount,
  message,
  reusable,
}: Readonly<{
  /** What is sold: a plan, or a room. */
  kind: DiscountKind
  /** Says if the form took it. */
  onFound: (voucher: VoucherDto) => boolean
  /** The code was the one of a discount. */
  onDiscount: (discount: DiscountDto) => boolean
  /** What the form has against the code that was added last. */
  message: string | null
  /** Used vouchers that can be used again, as the planned change that holds them is replaced. */
  reusable?: string[]
}>) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [typed, setTyped] = useState("")
  const [asking, setAsking] = useState(false)
  /** Heard, not seen: the list above shows it. */
  const [added, setAdded] = useState("")
  // Null once the code is changed: what was said was about the one before.
  const [said, setSaid] = useState<{ problem: string | null } | null>({ problem: null })

  // The form can change while the code is checked.
  const latest = useRef({ onFound, onDiscount })
  useEffect(() => {
    latest.current = { onFound, onDiscount }
  })

  // A code that is typed but not added would be left out of the save without a word. The browser asks no
  // read-only field, so the field is never one, also while the code is checked.
  useEffect(() => {
    input.current?.setCustomValidity(typed.trim() ? "Add this code, or empty the field." : "")
  }, [typed])

  const add = async () => {
    if (asking || !typed.trim()) return
    setAsking(true)
    setAdded("")
    const found = await findCode(typed, kind, reusable)
    setAsking(false)
    if ("problem" in found) return setSaid(found)
    setTyped("")
    setSaid({ problem: null })
    setAdded(addedWords(found, "voucher" in found ? latest.current.onFound(found.voucher) : latest.current.onDiscount(found.discount)))
  }

  const wrong = said && (said.problem ?? message)

  return (
    <Field id={id} label="Voucher or discount code" problem={wrong}>
      <div className="flex gap-2">
        <Input
          ref={input}
          id={id}
          aria-describedby={`${id}-note`}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          aria-readonly={asking}
          aria-invalid={Boolean(wrong)}
          value={typed}
          onChange={(event) => {
            if (asking) return
            setTyped(event.target.value)
            setSaid(null)
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            // It adds the code and never saves the form.
            event.preventDefault()
            add()
          }}
          className="h-11 max-w-xs md:text-base"
        />
        <Button type="button" variant="outline" size="touch" aria-disabled={asking} onClick={add}>
          {asking ? "Checking…" : "Add"}
        </Button>
        <span role="status" className="sr-only">{added}</span>
      </div>
    </Field>
  )
}
