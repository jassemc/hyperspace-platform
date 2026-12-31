import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { RowBars } from "./bars"

const rows = [
  { id: "a", label: "Full time", value: 1200, note: "32% won" },
  { id: "b", label: "Part time", value: 0 },
  { id: "c", label: "Flex", value: -5 },
]

describe("RowBars", () => {
  it("writes money unless told to count", () => {
    expect(renderToStaticMarkup(<RowBars rows={rows} />)).toContain("1,200 TND")
    const counts = renderToStaticMarkup(<RowBars rows={rows} unit="count" />)
    expect(counts).toContain("1,200")
    expect(counts).toContain("32% won")
    expect(counts).not.toContain("TND")
  })

  it("draws a bar only for a figure above zero, and still writes the others", () => {
    const markup = renderToStaticMarkup(<RowBars rows={rows} />)
    expect(markup.match(/<li/g)).toHaveLength(3)
    expect(markup.match(/bg-chart-1/g)).toHaveLength(1)
    expect(markup).toContain("-5 TND")
  })
})
