import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { heights, SparkChart, type Spark } from "./spark"

const draw = (spark: Spark) => renderToStaticMarkup(<SparkChart spark={spark} />)
const widths = (markup: string) => [...markup.matchAll(/width:max\(2px, ([\d.]+)%/g)].map(([, width]) => Number(width))

describe("heights", () => {
  it("runs from zero to the largest", () => expect(heights([0, 5, 10])).toEqual([0, 0.5, 1]))
  it("keeps zero in view when a value is below it", () => expect(heights([-10, 0, 10])).toEqual([0, 0.5, 1]))
  it("never divides by zero", () => expect(heights([0, 0])).toEqual([0, 0]))
})

describe("SparkChart", () => {
  it("is hidden from screen readers", () => expect(draw({ kind: "gauge", share: 0.5 })).toContain('aria-hidden="true"'))

  it.each<[string, Spark]>([
    ["a line of zeros", { kind: "line", values: [0, 0] }],
    ["a single point", { kind: "line", values: [4] }],
    ["bars of zeros", { kind: "bars", values: [0, 0] }],
    ["no bars", { kind: "bars", values: [] }],
    ["parts of nothing", { kind: "split", parts: [0, 0] }],
  ])("draws only a base line for %s", (_, spark) => {
    const markup = draw(spark)
    expect(markup).toContain("h-px")
    expect(markup).not.toMatch(/<path|NaN|height:/)
  })

  const curve = (values: number[]) =>
    [...(/ d="(M[^"L]*)" fill="none"/.exec(draw({ kind: "line", values }))?.[1] ?? "").matchAll(/[MC]([^MC]+)/g)].map(([, part]) => part.split(" ").map(Number))

  it("draws a curve through every value, without dots", () => {
    expect(curve([0, 5, 10, 0]).map((part) => part.slice(-2))).toEqual([[0, 30], [33.33, 16], [66.67, 2], [100, 30]])
    expect(draw({ kind: "line", values: [0, 5, 10, 0] })).not.toMatch(/<circle|rounded-full/)
  })

  it("keeps a steady rise straight, not in steps", () => {
    const [, first] = curve([0, 5, 10])
    expect(first[1]).toBeCloseTo(30 - 14 / 3, 1)
    expect(first[3]).toBeCloseTo(16 + 14 / 3, 1)
  })

  it.each([[[0, 0, 0, 9]], [[1, 8, 2, 9, 9, 0]], [[-5, 3, 4, 20]], [[3, 7]]])("never draws above or below its values (%j)", (values) => {
    const parts = curve(values)
    parts.slice(1).forEach((part, index) => {
      const ends = [parts[index].at(-1)!, part[5]]
      for (const y of [part[1], part[3]]) {
        expect(y).toBeGreaterThanOrEqual(Math.min(...ends) - 0.02)
        expect(y).toBeLessThanOrEqual(Math.max(...ends) + 0.02)
      }
    })
  })

  it("draws no bar for zero", () => {
    const markup = draw({ kind: "bars", values: [1, 0, 2] })
    expect([...markup.matchAll(/height:([\d.]+)%/g)].map(([, height]) => height)).toEqual(["50", "100"])
  })

  it("fills a gauge up to its share, and never past its end", () => {
    expect(widths(draw({ kind: "gauge", share: 0.625 }))).toEqual([62.5])
    expect(widths(draw({ kind: "gauge", share: 3 }))).toEqual([100])
    expect(widths(draw({ kind: "gauge", share: 0 }))).toEqual([])
  })

  it("says what stands at the ends of a gauge, to screen readers too", () => {
    const markup = draw({ kind: "gauge", share: 0.4, ends: { part: "6 won", whole: "9 lost" } })
    const [, words] = markup.split(/<\/span><\/span>(?=<span class="mt)/)
    expect(words).toMatch(/6 won.*9 lost/)
    expect(words).not.toContain("aria-hidden")
  })

  it("gives a part its own colour", () => {
    const markup = draw({ kind: "split", parts: [2, 1], fills: ["bg-chart-1", "bg-destructive"] })
    expect(markup).toContain("bg-chart-1")
    expect(markup).toContain("bg-destructive")
  })
})
