import { describe, expect, it } from "vitest"
import type { BookingCreditChoiceDto } from "@/lib/service/HsService"
import { creditQuestion, creditReturn } from "./credit-question"

const tray = { extraId: "1", name: "Coffee tray", priceHt: 25, vatRate: 19, totalTtc: 29.75 }
const choice = (over: Partial<BookingCreditChoiceDto> = {}): BookingCreditChoiceDto => ({
  newCredits: 2,
  hours: 2,
  withCredits: { credits: 2, roomHt: null, roomTtc: null, extras: [tray], totalHt: 25, totalTtc: 29.75 },
  withoutCredits: { credits: 0, roomHt: 40, roomTtc: 47.6, extras: [tray], totalHt: 65, totalTtc: 77.35 },
  sources: [{ membershipId: "m", planName: "Full time +", available: 8 }],
  invoiceNumber: null,
  ...over,
})

describe("creditQuestion", () => {
  it("says what they have, what it takes and what each answer costs", () => {
    expect(creditQuestion(choice(), "Hama")).toEqual({
      have: "Hama has 8 room hours left on Full time +.",
      take: "This booking would use 2 of them.",
      withCredits: { total: "29.75 TND TTC", parts: "Coffee tray 29.75 TND" },
      withoutCredits: { total: "77.35 TND TTC", parts: "Room 47.6 TND, Coffee tray 29.75 TND" },
      invoice: null,
      use: "Use 2 credits",
    })
  })

  it("says when credits do not cover every hour", () => {
    const asked = creditQuestion(
      choice({
        newCredits: 1,
        withCredits: { credits: 1, roomHt: 20, roomTtc: 23.8, extras: [], totalHt: 20, totalTtc: 23.8 },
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
        withCredits: { credits: 3, roomHt: null, roomTtc: null, extras: [], totalHt: 0, totalTtc: 0 },
        withoutCredits: { credits: 2, roomHt: 20, roomTtc: 23.8, extras: [], totalHt: 20, totalTtc: 23.8 },
      }),
      "Hama",
    )
    expect(asked.take).toBe("This booking already uses 2 credits and would use 1 more.")
    expect(asked.withCredits).toEqual({ total: "Nothing to pay", parts: null })
    expect(asked.withoutCredits).toEqual({ total: "23.8 TND TTC", parts: null })
  })

  it("names every plan, the invoice, and a room only credits can pay for", () => {
    const asked = creditQuestion(
      choice({
        sources: [
          { membershipId: "a", planName: "Part time", available: 1 },
          { membershipId: "b", planName: "Team", available: 5 },
        ],
        invoiceNumber: "T-2026-0018",
        withoutCredits: null,
      }),
      null,
    )
    expect(asked.have).toBe("They have 1 room hour left on Part time and 5 room hours left on Team.")
    expect(asked.invoice).toBe(
      "The room is already on T-2026-0018. Using credits adds a correction to the next invoice or receipt.",
    )
    expect(asked.withoutCredits).toBeNull()
  })
})

describe("creditReturn", () => {
  const source = { membershipId: "m", planName: "Full time +", credits: 2, lost: 0 }
  const giving = (...sources: (typeof source)[]) =>
    creditReturn({
      withCredits: { credits: 2, roomHt: null, roomTtc: null, extras: [tray], totalHt: 25, totalTtc: 29.75 },
      withoutCredits: { credits: 0, roomHt: 40, roomTtc: 47.6, extras: [tray], totalHt: 65, totalTtc: 77.35 },
      sources,
    })

  it("says where the credits go and what the booking costs then", () => {
    expect(giving(source)).toEqual({
      back: "This gives back 2 room hours to Full time +.",
      lost: null,
      now: { total: "29.75 TND TTC", parts: "Coffee tray 29.75 TND" },
      after: { total: "77.35 TND TTC", parts: "Room 47.6 TND, Coffee tray 29.75 TND" },
      giveBack: "Give back 2 credits",
    })
  })

  it("warns about credits nobody can use again", () => {
    expect(giving({ ...source, lost: 1 }).lost).toBe("1 of them cannot be used again: expired, or the plan has ended.")
    expect(giving({ ...source, lost: 2 }).lost).toBe("Nobody can use them again: they have expired or the plan has ended.")
    expect(giving({ ...source, credits: 1, lost: 1 }).lost).toBe("Nobody can use it again: it has expired or the plan has ended.")
  })

  it("names every plan", () => {
    const { back, giveBack } = giving({ ...source, credits: 1 }, { ...source, planName: "Team" })
    expect(back).toBe("This gives back 1 room hour to Full time + and 2 room hours to Team.")
    expect(giveBack).toBe("Give back 3 credits")
  })
})
