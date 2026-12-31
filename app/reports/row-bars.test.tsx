import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SplitList } from "./bars"
import { shareRows } from "./tab-markup"

const rows = [
  { id: "a", label: "Full time", value: 1200, note: "32% won" },
  { id: "b", label: "Part time", value: 0 },
  { id: "c", label: "Flex", value: -5 },
  { id: "d", label: "Office", value: 400 },
]

describe("SplitList", () => {
  it("writes money unless told to count, and the share of each", () => {
    expect(shareRows(renderToStaticMarkup(<SplitList rows={rows} />))).toEqual([
      ["Full time", "32% won", "1,200 TND", "75%"],
      ["Part time", "0 TND", "0%"],
      ["Flex", "-5 TND", "0%"],
      ["Office", "400 TND", "25%"],
    ])
    expect(renderToStaticMarkup(<SplitList rows={rows} unit="count" />)).not.toContain("TND")
  })

  it("draws a part only for a figure above zero, in the shade of its row", () => {
    const [meter, list] = renderToStaticMarkup(<SplitList rows={rows} />).split("<ul")
    expect(meter.match(/bg-chart-\d/g)).toEqual(["bg-chart-1", "bg-chart-4"])
    expect(list.match(/bg-chart-\d/g)).toEqual(["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"])
  })
})
