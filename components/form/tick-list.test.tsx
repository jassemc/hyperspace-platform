import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { tickGroups, TickList } from "./tick-list"

const plans = [
  { value: "part", label: "Part time", group: "Coworking" },
  { value: "office", label: "Private office", group: "Offices" },
  { value: "full", label: "Full time", group: "Coworking" },
  { value: "old", label: "A plan ticked before" },
]
const names = (typed: string) => tickGroups(plans, typed).map(({ name, options }) => [name, options.filter(({ shown }) => shown).map(({ value }) => value)])

describe("tickGroups", () => {
  it("puts options of one group together, those without one last", () => {
    expect(names("")).toEqual([
      ["Coworking", ["part", "full"]],
      ["Offices", ["office"]],
      [undefined, ["old"]],
    ])
  })

  it("finds an option by its name or its group", () => {
    expect(names("office")).toEqual([["Coworking", []], ["Offices", ["office"]], [undefined, []]])
    expect(names("cowork")[0]).toEqual(["Coworking", ["part", "full"]])
  })
})

describe("TickList", () => {
  const many = (count: number) => Array.from({ length: count }, (_, index) => ({ value: `${index}`, label: `Option ${index}` }))
  const draw = (count: number) =>
    renderToStaticMarkup(<TickList label="Amenities" name="ids" options={many(count)} empty="" value={["1"]} onChange={() => {}} />)

  it("offers a search only when the list is long", () => {
    expect(draw(8)).not.toContain('type="search"')
    expect(draw(9)).toContain('type="search"')
  })

  it("does not post the search with the form", () => {
    expect(draw(9).match(/<input[^>]*type="search"[^>]*>/)?.[0]).not.toContain("name=")
  })
})
