import { creditText } from "@/lib/benefits"
import { formatPriceHt } from "@/lib/format"
import type { BookingCreditChoiceDto, BookingPriceOptionDto } from "@/lib/service/HsService"

export interface AnswerPrice {
  total: string
  /** What the total is made of, when it is more than one thing or not the room. */
  parts: string | null
}

const credits = (count: number) => `${count} ${count === 1 ? "credit" : "credits"}`

function answerPrice({ roomHt, extras, totalHt }: BookingPriceOptionDto): AnswerPrice {
  if (totalHt === 0) return { total: "Nothing to pay", parts: null }
  const parts = [
    ...(roomHt ? [`Room ${formatPriceHt(roomHt)}`] : []),
    ...extras.map(({ name, priceHt }) => `${name} ${formatPriceHt(priceHt)}`),
  ]
  return { total: `${formatPriceHt(totalHt)} HT`, parts: extras.length > 0 ? parts.join(", ") : null }
}

function taking({ newCredits, hours, withCredits, sources }: BookingCreditChoiceDto): string {
  const all = withCredits?.credits ?? newCredits
  const before = all - newCredits
  const left = sources.reduce((sum, { available }) => sum + available, 0)
  const most = left === newCredits ? (left === 1 ? "it" : "all of them") : `${newCredits} of them`
  const take =
    before > 0
      ? `This booking already uses ${credits(before)} and would use ${newCredits} more.`
      : `This booking would use ${most}.`
  return all < hours ? `${take} That covers ${all} of ${hours} hours, and the rest is paid.` : take
}

/** What staff are asked before a booking takes credits, in words. */
export function creditQuestion(choice: BookingCreditChoiceDto, customer: string | null) {
  const { withCredits, withoutCredits, sources, invoiceNumber, newCredits } = choice
  const plans = sources.map(({ planName, available }) => `${creditText("room_hour", available)} left on ${planName}`)
  return {
    have: `${customer ? `${customer} has` : "They have"} ${plans.join(" and ")}.`,
    take: taking(choice),
    withCredits: withCredits && answerPrice(withCredits),
    /** Null when the room has no price: only credits can pay for it. */
    withoutCredits: withoutCredits && answerPrice(withoutCredits),
    invoice: invoiceNumber
      ? `The room is already on invoice ${invoiceNumber}. Using credits adds a correction to the next invoice.`
      : null,
    use: `Use ${credits(newCredits)}`,
  }
}
