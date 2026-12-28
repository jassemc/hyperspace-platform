import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { AddList, type AddRow, inGroups } from "./add-list"

const part: AddRow = { id: "part", title: "Part time", detail: "a month", amount: "120 TND HT", group: "Coworking" }
const office: AddRow = { id: "office", title: "Private office", group: "Offices" }
const loose: AddRow = { id: "loose", title: "Loose" }
const full: AddRow = { id: "full", title: "Full time", group: "Coworking" }

describe("inGroups", () => {
  it("puts rows of one group together, those without one last", () => {
    expect(inGroups([loose, part, office, full]).map(({ name, rows }) => [name, rows.map(({ id }) => id)])).toEqual([
      ["Coworking", ["part", "full"]],
      ["Offices", ["office"]],
      [undefined, ["loose"]],
    ])
  })
})

describe("AddList", () => {
  const html = (chosen: AddRow[], offered: AddRow[]) =>
    renderToStaticMarkup(<AddList title="Plans" addTitle="Add a plan" findLabel="Find a plan" chosen={chosen} offered={offered} onAdd={() => {}} onRemove={() => {}} />)

  it("lets a chosen one be taken off and another be added", () => {
    const page = html([part], [office])
    expect(page).toContain('aria-label="Take off Part time"')
    expect(page).toContain("Add a plan")
    expect(page).toContain("Private office")
  })

  it("offers nothing when all are chosen", () => {
    expect(html([part], [])).not.toContain("Add a plan")
  })

  it("has a search only for a long list", () => {
    expect(html([], [office])).not.toContain("Find a plan")
    expect(html([], Array.from({ length: 9 }, (_, at) => ({ id: String(at), title: `Plan ${at}` })))).toContain("Find a plan")
  })
})
