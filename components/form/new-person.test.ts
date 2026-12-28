import { describe, expect, it } from "vitest"
import { newPersonGap, personFrom, postedPerson, samePhone } from "./new-person"

describe("personFrom", () => {
  it.each([
    ["Leila Ben Ali", { fullName: "Leila Ben Ali", phone: "", email: "" }],
    [" leila@example.test ", { fullName: "", phone: "", email: "leila@example.test" }],
    ["+216 22 123 456", { fullName: "", phone: "+216 22 123 456", email: "" }],
  ])("puts %s in the field it belongs to", (typed, person) => {
    expect(personFrom(typed)).toEqual(person)
  })
})

describe("newPersonGap", () => {
  const person = { fullName: "Leila", phone: "", email: "" }

  it("has nothing to say about someone already on record", () => {
    expect(newPersonGap(undefined)).toBeNull()
  })

  it("asks for a name, then for a phone or an email", () => {
    expect(newPersonGap({ ...person, fullName: " ", phone: "22 123 456" })).toBe("Enter the name of the new person.")
    expect(newPersonGap(person)).toBe("Enter a phone number or an email for Leila.")
  })

  it("is content with either one", () => {
    expect(newPersonGap({ ...person, phone: "22 123 456" })).toBeNull()
    expect(newPersonGap({ ...person, email: "leila@example.test" })).toBeNull()
  })

  it("waits for a whole email, even next to a phone", () => {
    expect(newPersonGap({ ...person, phone: "22 123 456", email: "leila@" })).toBe("The email is not complete.")
  })
})

describe("postedPerson", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData()
    for (const [name, value] of Object.entries(fields)) data.set(name, value)
    return data
  }

  it("leaves out what was not typed", () => {
    expect(postedPerson(form({ newPersonName: " Leila ", newPersonPhone: "22 123 456", newPersonEmail: "" }))).toEqual({
      fullName: "Leila",
      phone: "22 123 456",
      email: undefined,
    })
  })

  it("is absent when someone on record was chosen", () => {
    expect(postedPerson(form({ memberId: "m-1" }))).toBeUndefined()
  })
})

describe("samePhone", () => {
  it("ignores spaces and the country code", () => {
    expect(samePhone("+216 22 123 456", "22123456")).toBe(true)
    expect(samePhone("22 123 457", "22123456")).toBe(false)
    expect(samePhone(null, "22123456")).toBe(false)
  })
})
