import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { RequestedAs, Wants } from "./opportunity-parts"
import { formatRequestedDates } from "./requested-dates"

const render = (part: "member" | "requested", opportunity: Partial<OpportunityDto>) => {
  const Part = part === "member" ? RequestedAs : Wants
  return renderToStaticMarkup(<Part opportunity={opportunity as OpportunityDto} />)
}

const member = {
  id: "m1",
  fullName: "Sami Ben Ali",
  email: "sami@example.tn",
  phone: null,
}

// Far from any office or CI machine, so a browser-zone formatter would show.
const timezone = "Pacific/Kiritimati"
const booking = {
  id: "b1",
  startsAt: "2027-03-01T09:00:00.000Z",
  endsAt: "2027-03-01T11:00:00.000Z",
  status: "pending" as const,
  resourceName: "Meeting Room",
  timezone,
}

describe("Wants", () => {
  it("shows the booked room and its times in the booking's zone", () => {
    const html = render("requested", { interest: "meeting_room", booking })

    expect(html).toContain("Meeting Room")
    expect(html).toMatch(/Mon 1 Mar( 2027)?, 23:00 to Tue 2 Mar( 2027)?, 01:00/)
  })

  it("shows the room and dates staff added beside the booking", () => {
    const html = render("requested", {
      booking,
      requestedPlan: { id: "p1", name: "Monthly", priceHt: 200 },
      requestedResource: { id: "r2", name: "Open Space" },
      requestedDate: "2027-04-05",
      requestedEndDate: "2027-04-30",
    } as Partial<OpportunityDto>)

    expect(html).toContain("Monthly")
    expect(html).toContain("Open Space")
    expect(html).toContain(formatRequestedDates("2027-04-05", "2027-04-30"))
    // The request reads together; the booking follows with its own times.
    expect(html.indexOf("Open Space")).toBeLessThan(html.indexOf("Meeting Room"))
  })

  it.each([
    ["cancelled", "Cancelled"],
    ["no_show", "No show"],
  ] as const)("marks a %s booking", (status, label) => {
    expect(render("requested", { booking: { ...booking, status } })).toContain(label)
  })

  it.each(["pending", "confirmed"] as const)("adds no status to a %s booking", (status) => {
    const html = render("requested", { booking: { ...booking, status } })

    expect(html).not.toContain("Waiting")
    expect(html).not.toContain("Confirmed")
  })

  it("says when the request came from the waiting list", () => {
    expect(render("requested", { interest: "private_office", onWaitingList: true })).toContain("On the waiting list")
    expect(render("requested", { interest: "private_office", onWaitingList: false })).not.toContain("waiting list")
  })

  it("falls back to the interest when nothing was asked for", () => {
    expect(render("requested", { interest: "private_office", booking: null })).toContain("Private office")
  })
})

describe("RequestedAs", () => {
  it("shows the typed name when it differs", () => {
    const html = render("member", { member, contactName: "Leila Ben Ali" })

    expect(html).toContain("Requested as Leila Ben Ali")
  })

  it.each(["  sami  ben ali ", null, undefined])("adds nothing for the name %j", (contactName) => {
    expect(render("member", { member, contactName })).not.toContain("Requested as")
  })
})
