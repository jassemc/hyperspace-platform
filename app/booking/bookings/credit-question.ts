import { creditText } from "@/lib/benefits"
import { formatTtc, formatTtcAmount } from "@/lib/format"
import type { BookingCreditChoiceDto, BookingCreditReturnDto, BookingPriceOptionDto } from "@/lib/service/HsService"

export interface AnswerPrice {
  total: string
  /** What the total is made of, when it is more than one thing or not the room. */
  parts: string | null
}

const credits = (count: number) => `${count} ${count === 1 ? "credit" : "credits"}`

function answerPrice({ roomTtc, extras, totalHt, totalTtc }: BookingPriceOptionDto): AnswerPrice {
  if (totalHt === 0) return { total: "Nothing to pay", parts: null }
  const parts = [
    ...(roomTtc ? [`Room ${formatTtcAmount(roomTtc)}`] : []),
    ...extras.map(({ name, totalTtc: extraTtc }) => `${name} ${formatTtcAmount(extraTtc)}`),
  ]
  return { total: formatTtc(totalTtc), parts: extras.length > 0 ? parts.join(", ") : null }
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

/** "8 room hours left on Full time +", for every plan the credits would come from. */
export const creditsLeft = ({ sources }: Pick<BookingCreditChoiceDto, "sources">): string =>
  sources.map(({ planName, available }) => `${creditText("room_hour", available)} left on ${planName}`).join(" and ")

export const spendLabel = ({ newCredits }: Pick<BookingCreditChoiceDto, "newCredits">) => `Use ${credits(newCredits)}`

/** What staff are asked before a booking takes credits, in words. */
export function creditQuestion(choice: BookingCreditChoiceDto, customer: string | null) {
  const { withCredits, withoutCredits, invoiceNumber } = choice
  return {
    have: `${customer ? `${customer} has` : "They have"} ${creditsLeft(choice)}.`,
    take: taking(choice),
    withCredits: withCredits && answerPrice(withCredits),
    /** Null when the room has no price: only credits can pay for it. */
    withoutCredits: withoutCredits && answerPrice(withoutCredits),
    invoice: invoiceNumber
      ? `The room is already on ${invoiceNumber}. Using credits adds a correction to the next invoice or receipt.`
      : null,
    use: spendLabel(choice),
  }
}

/** What staff are asked before a booking is paid in money again, in words. */
export function creditReturn({ withCredits, withoutCredits, sources }: BookingCreditReturnDto) {
  const all = sources.reduce((sum, source) => sum + source.credits, 0)
  const lost = sources.reduce((sum, source) => sum + source.lost, 0)
  const back = sources.map((source) => `${creditText("room_hour", source.credits)} to ${source.planName}`)
  return {
    back: `This gives back ${back.join(" and ")}.`,
    /** Credits that ran out, or whose plan ended, since the booking took them. */
    lost:
      lost === 0
        ? null
        : lost === all
          ? `Nobody can use ${all === 1 ? "it" : "them"} again: ${all === 1 ? "it has" : "they have"} expired or the plan has ended.`
          : `${lost} of them cannot be used again: expired, or the plan has ended.`,
    now: answerPrice(withCredits),
    after: answerPrice(withoutCredits),
    giveBack: `Give back ${credits(all)}`,
  }
}
