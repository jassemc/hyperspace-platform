import { describe, expect, it } from "vitest"
import type { BookingCreditChoiceDto } from "@/lib/service/HsService"
import { creditQuestion } from "./credit-question"

const tray = { extraId: "1", name: "Coffee tray", priceHt: 25, vatRate: 19, totalTtc: 29.75 }
const choice = (over: Partial<BookingCreditChoiceDto> = {}): BookingCreditChoiceDto => ({
  newCredits: 2,
  hours: 2,
  withCredits: { credits: 2, roomHt: null, extras: [tray], totalHt: 25 },
  withoutCredits: { credits: 0, roomHt: 40, extras: [tray], totalHt: 65 },
  sources: [{ membershipId: "m", planName: "Full time +", available: 8 }],
  invoiceNumber: null,
  ...over,
})

describe("creditQuestion", () => {
  it("says what they have, what it takes and what each answer costs", () => {
    expect(creditQuestion(choice(), "Hama")).toEqual({
      have: "Hama has 8 room hours left on Full time +.",
      take: "This booking would use 2 of them.",
      withCredits: { total: "25 TND HT", parts: "Coffee tray 25 TND" },
      withoutCredits: { total: "65 TND HT", parts: "Room 40 TND, Coffee tray 25 TND" },
      invoice: null,
      use: "Use 2 credits",
    })
  })

  it("says when credits do not cover every hour", () => {
    const asked = creditQuestion(
      choice({
        newCredits: 1,
        withCredits: { credits: 1, roomHt: 20, extras: [], totalHt: 20 },
        sources: [{ membershipId: "m", planName: "Part time", available: 1 }],
      }),
      "Hama",
    )
    expect(asked.have).toBe("Hama has 1 room hour left on Part time.")
    expect(asked.take).toBe("This booking would use it. That covers 1 of 2 hours, and the rest is paid.")
    expect(asked.use).toBe("Use 1 credit")
  })

  it("counts only what is new when the booking already uses credits", () => {
    const asked = creditQuestion(
      choice({
        newCredits: 1,
        hours: 3,
        withCredits: { credits: 3, roomHt: null, extras: [], totalHt: 0 },
        withoutCredits: { credits: 2, roomHt: 20, extras: [], totalHt: 20 },
      }),
      "Hama",
    )
    expect(asked.take).toBe("This booking already uses 2 credits and would use 1 more.")
    expect(asked.withCredits).toEqual({ total: "Nothing to pay", parts: null })
    expect(asked.withoutCredits).toEqual({ total: "20 TND HT", parts: null })
  })

  it("names every plan, the invoice, and a room only credits can pay for", () => {
    const asked = creditQuestion(
      choice({
        sources: [
          { membershipId: "a", planName: "Part time", available: 1 },
          { membershipId: "b", planName: "Team", available: 5 },
        ],
        invoiceNumber: "HS-2026-0018",
        withoutCredits: null,
      }),
      null,
    )
    expect(asked.have).toBe("They have 1 room hour left on Part time and 5 room hours left on Team.")
    expect(asked.invoice).toBe(
      "The room is already on invoice HS-2026-0018. Using credits adds a correction to the next invoice.",
    )
    expect(asked.withoutCredits).toBeNull()
  })
})
