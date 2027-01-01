import { describe, expect, it } from "vitest"
import { createBody, isLimited, startingLasts, startingValueType, updateBody } from "./discount-body"

function form(fields: Record<string, string>, without?: string): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) if (name !== without) data.set(name, value)
  return data
}

const membership = {
  id: "d1",
  name: "Welcome",
  code: " freeweek ",
  kind: "plan",
  appliesToAll: "on",
  combinable: "on",
  valueType: "percent",
  percentOff: "20",
  lasts: "always",
}
const room = { ...membership, kind: "resource_rate", valueType: "amount", amountOffHt: "5" }
const freeWeek = { ...membership, valueType: "free", freeCount: "1", freeUnit: "week" }
const freeHours = { ...room, valueType: "free", freeCount: "2", freeUnit: "hour" }
const common = { name: "Welcome", code: "FREEWEEK", appliesToAll: true, planIds: [], resourceRateIds: [] }

describe("createBody", () => {
  it("sends free time without a percent, an amount or a duration", () => {
    // What a hidden field would post must not go out.
    expect(createBody(form({ ...freeWeek, lasts: "some", bills: "3" }))).toStrictEqual({
      body: { ...common, kind: "plan", isPublic: false, combinable: true, freeCount: 1, freeUnit: "week" },
    })
  })
  it("sends the number of bills", () => {
    expect(createBody(form({ ...membership, lasts: "one" }))).toMatchObject({ body: { percentOff: 20, durationCycles: 1 } })
    expect(createBody(form({ ...membership, lasts: "some", bills: "3" }))).toMatchObject({ body: { durationCycles: 3 } })
  })
  it("says when it cannot be combined", () => {
    expect(createBody(form(membership, "combinable"))).toMatchObject({ body: { combinable: false } })
  })
  it("keeps a limited discount off the website", () => {
    expect(createBody(form({ ...membership, isPublic: "on" }))).toMatchObject({ body: { isPublic: true } })
    expect(createBody(form({ ...membership, isPublic: "on", lasts: "one" }))).toMatchObject({ body: { isPublic: false } })
    expect(createBody(form({ ...freeWeek, isPublic: "on" }))).toMatchObject({ body: { isPublic: false } })
  })
  it("sends nothing about duration or combining for rooms", () => {
    expect(createBody(form({ ...room, lasts: "one" }))).toStrictEqual({
      body: { ...common, kind: "resource_rate", isPublic: false, amountOffHt: 5 },
    })
  })
  it("sends free hours for rooms", () => {
    expect(createBody(form(freeHours))).toStrictEqual({
      body: { ...common, kind: "resource_rate", isPublic: false, freeCount: 2, freeUnit: "hour" },
    })
  })
  it("asks for what is missing", () => {
    expect(createBody(form({ ...freeWeek, freeCount: "1.5" }))).toEqual({ error: "Enter a whole number of free time, from 1 to 366." })
    expect(createBody(form({ ...freeWeek, freeUnit: "" }))).toEqual({ error: "Choose days, weeks or months." })
    expect(createBody(form({ ...freeWeek, freeUnit: "hour" }))).toEqual({ error: "Choose days, weeks or months." })
    expect(createBody(form({ ...freeHours, freeUnit: "week" }))).toEqual({ error: "Choose hours or days." })
    expect(createBody(form({ ...membership, lasts: "some" }))).toEqual({ error: "Enter a whole number of bills, from 1 to 120." })
    expect(createBody(form({ ...membership, percentOff: "" }))).toEqual({ error: "Enter how much it takes off." })
  })
})

describe("updateBody", () => {
  it("sends a free week saved unchanged as it is stored", () => {
    expect(updateBody(form(freeWeek))).toStrictEqual({
      id: "d1",
      body: {
        ...common,
        isPublic: false,
        combinable: true,
        percentOff: null,
        amountOffHt: null,
        freeCount: 1,
        freeUnit: "week",
        durationCycles: null,
        validFrom: null,
        validUntil: null,
      },
    })
  })
  it("clears the other values when the kind of value changes", () => {
    expect(updateBody(form(membership))).toMatchObject({
      body: { percentOff: 20, amountOffHt: null, freeCount: null, freeUnit: null, durationCycles: null },
    })
  })
  it("sends a room discount without combining, and clears what only a membership has", () => {
    expect(updateBody(form({ ...room, lasts: "some", bills: "3" }))).toStrictEqual({
      id: "d1",
      body: {
        ...common,
        isPublic: false,
        percentOff: null,
        amountOffHt: 5,
        freeCount: null,
        freeUnit: null,
        durationCycles: null,
        validFrom: null,
        validUntil: null,
      },
    })
  })
  it("needs the discount it is for", () => {
    expect(updateBody(form(membership, "id"))).toEqual({ error: "The discount is missing. Reload the page." })
  })
})

describe("a stored discount in the form", () => {
  it("opens on the kind of value it has", () => {
    expect(startingValueType({ percentOff: 20, amountOffHt: null, freeCount: null })).toBe("percent")
    expect(startingValueType({ percentOff: null, amountOffHt: 5, freeCount: null })).toBe("amount")
    expect(startingValueType({ percentOff: null, amountOffHt: null, freeCount: 1 })).toBe("free")
    expect(startingValueType(undefined)).toBe("percent")
  })
  it("opens on how long it lasts", () => {
    expect([null, undefined, 1, 2, 12].map(startingLasts)).toEqual(["always", "always", "one", "some", "some"])
  })
})

it("is limited with free time or a number of bills, and never for rooms", () => {
  expect(isLimited("plan", "percent", "always")).toBe(false)
  expect(isLimited("plan", "amount", "one")).toBe(true)
  expect(isLimited("plan", "free", "always")).toBe(true)
  expect(isLimited("resource_rate", "percent", "some")).toBe(false)
})
