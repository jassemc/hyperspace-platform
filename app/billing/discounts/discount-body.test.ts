import { describe, expect, it } from "vitest"
import { createBody, updateBody } from "./discount-body"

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
  it("asks for what is missing", () => {
    expect(createBody(form({ ...room, valueType: "free", freeCount: "1", freeUnit: "day" }))).toEqual({ error: "Free time is only for memberships." })
    expect(createBody(form({ ...freeWeek, freeCount: "1.5" }))).toEqual({ error: "Enter a whole number of free time, from 1 to 366." })
    expect(createBody(form({ ...freeWeek, freeUnit: "" }))).toEqual({ error: "Choose days, weeks or months." })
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
  it("needs the discount it is for", () => {
    expect(updateBody(form(membership, "id"))).toEqual({ error: "The discount is missing. Reload the page." })
  })
})
