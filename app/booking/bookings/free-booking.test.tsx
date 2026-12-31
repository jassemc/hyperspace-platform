import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { FreeBooking, type FreeReasonChoice } from "./free-booking"

const draw = (checked: boolean, reason: FreeReasonChoice = "") =>
  renderToStaticMarkup(<FreeBooking checked={checked} onCheckedChange={() => {}} reason={reason} onReasonChange={() => {}} />)

describe("FreeBooking", () => {
  it("asks for no reason until it is free", () => {
    expect(draw(false)).not.toContain("freeReason")
  })

  it("chooses no reason by itself", () => {
    expect(draw(true)).toContain('<option value="" selected="">Choose a reason</option>')
  })

  it("keeps the reason that was chosen", () => {
    expect(draw(true, "staff")).toContain('<option value="staff" selected="">Staff use</option>')
  })
})
