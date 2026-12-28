import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { RangeCalendar } from "./range-calendar"

const draw = (props: { min?: string; from?: string }) =>
  renderToStaticMarkup(
    <RangeCalendar range={props.from ? { from: props.from, to: null } : null} today="2026-12-28" min={props.min} onPick={() => {}} />
  )
const day = (html: string, name: string) => html.match(new RegExp(`<button[^>]*aria-label="${name}"[^>]*>`))?.[0]

describe("RangeCalendar", () => {
  it("blocks the days before the first one allowed", () => {
    const html = draw({ min: "2026-12-29" })
    expect(day(html, "Monday,? 28 December 2026")).toContain('aria-disabled="true"')
    expect(day(html, "Tuesday,? 29 December 2026")).not.toContain("aria-disabled")
  })

  it("blocks nothing without one", () => {
    expect(draw({})).not.toContain("aria-disabled")
  })

  it("opens on the first day allowed when that is later than today", () => {
    expect(draw({ min: "2027-02-03" })).toContain("February 2027")
  })

  it("opens on the chosen day", () => {
    expect(draw({ min: "2027-02-03", from: "2027-03-05" })).toContain("March 2027")
  })
})
