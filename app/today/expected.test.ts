import { describe, expect, it } from "vitest"
import { reasonText, tomorrowText } from "./expected"

const TUNIS = "Africa/Tunis" // UTC+1
const booking = { kind: "booking", label: "Meeting room", startsAt: "2026-12-29T13:00:00Z", endsAt: "2026-12-29T15:00:00Z" }

describe("reasonText", () => {
  it.each([
    [{ ...booking, unpaidTtc: 0 }, "Meeting room 14:00 to 16:00"],
    [{ ...booking, unpaidTtc: 150 }, "Meeting room 14:00 to 16:00, 150 TND TTC unpaid"],
    [{ kind: "trial_request", label: "" }, "Asked for a trial day"],
    [{ kind: "membership_start", label: "Full time" }, "Full time starts today"],
    [{ kind: "day_pass", label: "Day pass", paid: true }, "Day pass for today"],
    [{ kind: "day_pass", label: "Day pass", paid: false }, "Day pass for today, not paid yet"],
  ])("writes %o", (reason, text) => expect(reasonText(reason as never, TUNIS)).toBe(text))
})

const none = { bookings: 0, firstStartsAt: null, membershipsStarting: 0, dayPasses: 0, trialRequests: 0, closed: false }
const first = "2026-12-30T08:00:00Z"

describe("tomorrowText", () => {
  it.each([
    [{ ...none, bookings: 2, firstStartsAt: first, membershipsStarting: 1 }, "Tomorrow: 2 bookings, the first at 09:00. 1 membership starts."],
    [{ ...none, dayPasses: 2, trialRequests: 1 }, "Tomorrow: no bookings yet. 2 day passes. 1 trial day asked for."],
    [none, "Tomorrow: nothing booked yet."],
    [{ ...none, bookings: 1, firstStartsAt: first, closed: true }, "Closed tomorrow. 1 booking, the first at 09:00."],
    [{ ...none, membershipsStarting: 2, dayPasses: 1, trialRequests: 2 }, "Tomorrow: no bookings yet. 2 memberships start. 1 day pass. 2 trial days asked for."],
    [{ ...none, closed: true }, "Closed tomorrow."],
  ])("writes %o", (tomorrow, text) => expect(tomorrowText(tomorrow, TUNIS)).toBe(text))
})
