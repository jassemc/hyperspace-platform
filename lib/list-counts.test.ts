import { expect, it } from "vitest"
import { countOf } from "./list-counts"

it("reads the number of a tab, and does not say 0 for what is not known", () => {
  const counts = { counts: [{ key: "sent", count: 3 }, { key: "void", count: 0 }] }
  expect(countOf(counts, "sent")).toBe(3)
  expect(countOf(counts, "void")).toBe(0)
  expect(countOf(counts, "overdue")).toBeUndefined()
  expect(countOf(null, "sent")).toBeUndefined()
})
