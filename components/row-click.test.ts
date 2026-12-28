import type { MouseEvent } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { isRowClick } from "./row-click"

/** A click on something in the row, or drawn outside it, on a control or not. */
const click = ({ inside = true, onControl = false, ...keys }: { inside?: boolean; onControl?: boolean; metaKey?: boolean; defaultPrevented?: boolean } = {}) =>
  isRowClick({
    ...keys,
    target: { closest: () => (onControl ? {} : null) },
    currentTarget: { contains: () => inside },
  } as unknown as MouseEvent<HTMLElement>)

describe("isRowClick", () => {
  let selected = ""
  beforeEach(() => vi.stubGlobal("window", { getSelection: () => ({ toString: () => selected }) }))
  afterEach(() => {
    selected = ""
    vi.unstubAllGlobals()
  })

  it("takes a click on the text of a row", () => expect(click()).toBe(true))
  it("leaves the name and the menu button to themselves", () => expect(click({ onControl: true })).toBe(false))
  it("ignores a menu or dialog opened from the row", () => expect(click({ inside: false })).toBe(false))
  it("ignores a click with a key held, or one already answered", () => {
    expect(click({ metaKey: true })).toBe(false)
    expect(click({ defaultPrevented: true })).toBe(false)
  })
  it("ignores the end of a text selection", () => {
    selected = "Hama"
    expect(click()).toBe(false)
  })
})
