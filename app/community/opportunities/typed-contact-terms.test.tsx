import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { TypedContactTerms } from "./typed-contact-terms"

/** Label and value of every row, in order. */
const rows = (name: string | null, phone: string | null) => {
  const html = renderToStaticMarkup(<TypedContactTerms name={name} phone={phone} />)
  return [...html.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map(
    ([, label, value]) => [label, value]
  )
}

describe("TypedContactTerms", () => {
  it("puts each value on its own row", () => {
    expect(rows("Leila Ben Ali", "22 222 222")).toEqual([
      ["Requested as", "Leila Ben Ali"],
      ["Phone given", "22 222 222"],
    ])
  })

  it("shows only the row that has a value", () => {
    expect(rows("Leila Ben Ali", null)).toEqual([["Requested as", "Leila Ben Ali"]])
    expect(rows(null, "22 222 222")).toEqual([["Phone given", "22 222 222"]])
  })

  it("renders nothing without a value", () => {
    expect(renderToStaticMarkup(<TypedContactTerms name={null} phone={null} />)).toBe("")
  })
})
