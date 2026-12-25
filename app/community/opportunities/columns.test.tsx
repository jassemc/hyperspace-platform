import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { formatDateTime } from "@/lib/format"
import { createColumns } from "./columns"

const columns = createColumns({ onDetails: () => {}, onEdit: () => {}, onConvert: () => {} })

const render = (columnId: "member" | "requested", opportunity: Partial<OpportunityDto>) => {
  const cell = columns.find((column) => column.id === columnId)!.cell as (context: {
    row: { original: OpportunityDto }
  }) => ReactNode
  return renderToStaticMarkup(<>{cell({ row: { original: opportunity as OpportunityDto } })}</>)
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

describe("Requested cell", () => {
  it("shows the booked space and its times in the booking's zone", () => {
    const html = render("requested", { booking })

    expect(html).toContain("Meeting Room")
    expect(html).toContain("1 Mar 2027, 23:00")
    expect(html).toContain("2 Mar 2027, 01:00")
    expect(html).toContain(formatDateTime(booking.startsAt, timezone))
    expect(html).not.toContain("No plan")
    expect(html).not.toContain(">-<")
  })

  it.each([
    ["cancelled", "Cancelled"],
    ["no_show", "No show"],
  ] as const)("marks a %s booking", (status, label) => {
    expect(render("requested", { booking: { ...booking, status } })).toContain(label)
  })

  it.each(["pending", "confirmed"] as const)("adds no status to a %s booking", (status) => {
    const html = render("requested", { booking: { ...booking, status } })

    expect(html).not.toContain("Pending")
    expect(html).not.toContain("Confirmed")
  })

  it("keeps the plan beside a booking staff added a plan to", () => {
    const html = render("requested", {
      booking,
      requestedPlan: { id: "p1", name: "Monthly", priceHt: 200 },
    } as Partial<OpportunityDto>)

    expect(html).toContain("Monthly")
    expect(html).toContain("Meeting Room")
  })

  it("shows a plan lead as before", () => {
    const html = render("requested", {
      requestedPlan: { id: "p1", name: "Monthly", priceHt: 200 },
    } as Partial<OpportunityDto>)

    expect(html).toContain("Monthly")
    expect(html).toContain("Space to assign")
  })

  it("shows a dash when nothing was asked for", () => {
    expect(render("requested", { booking: null })).toContain(">-<")
  })
})

describe("Member cell", () => {
  it("shows the typed name under the email when it differs", () => {
    const html = render("member", { member, contactName: "Leila Ben Ali" })

    expect(html).toContain("Requested as Leila Ben Ali")
    expect(html.indexOf("Requested as")).toBeGreaterThan(html.indexOf(member.email))
  })

  it.each(["  sami  ben ali ", null, undefined])("adds nothing for the name %j", (contactName) => {
    expect(render("member", { member, contactName })).not.toContain("Requested as")
  })
})
