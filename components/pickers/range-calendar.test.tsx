import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { RangeCalendar } from "./range-calendar"

const draw = ({ from, ...props }: { min?: string; max?: string; from?: string; month?: string; blocked?: (day: string) => boolean; note?: (day: string) => string }) =>
  renderToStaticMarkup(
    <RangeCalendar range={from ? { from, to: null } : null} today="2026-12-28" {...props} onPick={() => {}} />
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

  it("blocks the days after the last one allowed, and the months after it", () => {
    const html = draw({ max: "2026-12-28" })
    expect(day(html, "Monday,? 28 December 2026")).not.toContain("aria-disabled")
    expect(day(html, "Tuesday,? 29 December 2026")).toContain('aria-disabled="true"')
    expect(day(html, "Next month")).toContain('aria-disabled="true"')
    expect(day(html, "Previous month")).not.toContain("aria-disabled")
  })

  it("does not go back before the month of the first day allowed", () => {
    expect(day(draw({ min: "2026-12-05" }), "Previous month")).toContain('aria-disabled="true"')
  })

  it("blocks single days and says why", () => {
    const html = draw({ blocked: (day) => day === "2026-12-30", note: (day) => (day === "2026-12-30" ? "Closed" : "3 free") })
    expect(day(html, "Wednesday,? 30 December 2026, Closed")).toContain('aria-disabled="true"')
    expect(day(html, "Thursday,? 31 December 2026, 3 free")).not.toContain("aria-disabled")
  })

  it("opens on the month asked for", () => {
    expect(draw({ from: "2026-12-05", month: "2027-02" })).toContain("February 2027")
  })
})
