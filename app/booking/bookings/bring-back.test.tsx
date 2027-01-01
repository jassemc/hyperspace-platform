import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { bringBackBooking, getBringBackPreview } from "@/lib/service"
import type { BookingDto, BringBackPreviewDto } from "@/lib/service/HsService"
import { bringBackAction, previewBringBackAction } from "./actions"
import { BookingActionItems } from "./booking-action-items"
import { bookingMessage } from "./booking-rules"
import { bringBackText } from "./bring-back"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ bringBackBooking: vi.fn(), getBringBackPreview: vi.fn() }))
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <li>{children}</li>,
  DropdownMenuSeparator: () => null,
}))

const NOW = new Date("2027-01-10T08:00:00Z")
const booking = (over: Partial<BookingDto> = {}) =>
  ({ status: "cancelled", statusBeforeCancel: "confirmed", isFree: false, priceHt: 90, startsAt: "2027-02-01T09:00:00Z", endsAt: "2027-02-01T12:00:00Z", ...over }) as BookingDto
const price = (totalHt: number) => ({ credits: 0, roomHt: totalHt, extras: [], totalHt, totalTtc: totalHt * 1.19 })
const preview = (over: object = {}) =>
  ({ status: "confirmed", voucherLost: null, refundedInvoice: null, choice: { newCredits: 0, withoutCredits: price(90), withCredits: price(90) }, ...over }) as unknown as BringBackPreviewDto

describe("what bringing a booking back says", () => {
  it.each<[string, BringBackPreviewDto, BookingDto, string[]]>([
    ["confirmed", preview(), booking(), ["It is confirmed again at the agreed price, 107.1 TND TTC."]],
    ["free", preview({ choice: { withoutCredits: price(0) } }), booking({ isFree: true, priceHt: null }), ["It is confirmed again, still free."]],
    ["nothing to pay", preview({ choice: { withoutCredits: price(0) } }), booking({ priceHt: 0 }), ["It is confirmed again, with nothing to pay."]],
    ["paid with credits before", preview(), booking({ priceHt: null }), ["It is confirmed again. Credits paid for it before; in money it costs today’s price, 107.1 TND TTC."]],
    ["only credits can pay", preview({ choice: { newCredits: 3, withoutCredits: null } }), booking({ priceHt: null }), ["It is confirmed again, paid with credits."]],
    ["voucher gone", preview({ voucherLost: "K7PM-4XQ2" }), booking({ priceHt: 30 }), ["It is confirmed again for 107.1 TND TTC.", "Voucher K7PM-4XQ2 can no longer be used, so the price is without it."]],
    ["refunded already", preview({ refundedInvoice: "HS-2027-0049" }), booking(), ["It is confirmed again at the agreed price, 107.1 TND TTC.", "HS-2027-0049 was already refunded, so this is billed again."]],
    ["refunded, and nothing to pay", preview({ refundedInvoice: "HS-2027-0049", choice: { withoutCredits: price(0) } }), booking({ priceHt: 0 }), ["It is confirmed again, with nothing to pay."]],
    ["refunded, and only credits can pay", preview({ refundedInvoice: "HS-2027-0049", choice: { newCredits: 3, withoutCredits: null } }), booking({ priceHt: null }), ["It is confirmed again, paid with credits."]],
    ["refunded, and credits could pay", preview({ refundedInvoice: "HS-2027-0049", choice: { newCredits: 3, withoutCredits: price(90) } }), booking(), ["It is confirmed again at the agreed price, 107.1 TND TTC.", "HS-2027-0049 was already refunded, so this is billed again, unless credits pay for it."]],
    ["a request", preview({ status: "pending" }), booking({ statusBeforeCancel: "pending" }), ["It waits for an answer again."]],
    ["not on record", preview({ status: "pending" }), booking({ statusBeforeCancel: null }), ["It was cancelled before the app kept its price. It waits for an answer again, at today’s price."]],
  ])("%s", (_, answer, row, said) => {
    expect(bringBackText(answer, row, NOW)).toEqual(said)
  })

  it("says when its time is over", () => {
    expect(bringBackText(preview(), booking({ startsAt: "2027-01-09T09:00:00Z", endsAt: "2027-01-09T10:00:00Z" }), NOW)).toContain("This time is already over.")
  })
})

describe("the menu", () => {
  const none = { canEdit: false, canConfirm: false, canCancel: false, canMarkNoShow: false, canUndoNoShow: false, arrival: "no" as const, editHint: undefined, confirmHint: undefined, cancelHint: undefined, noShowHint: undefined }
  const menu = (can: object) =>
    renderToStaticMarkup(<BookingActionItems can={{ ...none, canBringBack: false, ...can }} onEdit={vi.fn()} onAsk={vi.fn()} onChange={vi.fn()} onlyPossible />)

  it("of a cancelled booking has nothing but Bring back", () => {
    expect(menu({ canBringBack: true }).match(/<li>/g)).toHaveLength(1)
    expect(menu({ canBringBack: true })).toContain("Bring back")
  })
  it("of any other booking does not have it", () => expect(menu({ canCancel: true })).not.toContain("Bring back"))
})

describe("the actions", () => {
  beforeEach(() => vi.resetAllMocks())
  const refusal = (type: string) => new HttpError("No", 409, { type, detail: "English from the API" })
  const form = (fields: Record<string, string>) => {
    const data = new FormData()
    for (const [name, value] of Object.entries(fields)) data.set(name, value)
    return data
  }

  it.each([["yes", true], ["no", false]])("sends the answer %s about credits", async (useCredits, sent) => {
    expect(await bringBackAction({}, form({ id: "b-1", useCredits }))).toEqual({ success: true })
    expect(bringBackBooking).toHaveBeenCalledExactlyOnceWith("b-1", { useCredits: sent })
  })

  it("says why it cannot come back before anybody presses the button", async () => {
    vi.mocked(getBringBackPreview).mockRejectedValue(refusal("booking_conflict"))
    expect(await previewBringBackAction("b-1")).toEqual({ error: "Someone else has the room at this time now, so this booking cannot come back." })
  })

  it("keeps those words in the message after the save", () => {
    expect(bookingMessage("bring_back", { problemType: "booking_conflict" }, "x")).toBe("Someone else has the room at this time now, so this booking cannot come back.")
  })
})
