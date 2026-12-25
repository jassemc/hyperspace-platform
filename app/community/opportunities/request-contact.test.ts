import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { differentContact } from "./request-contact"

const lead = (fields: Partial<OpportunityDto>, fullName = "Sami Ben Ali") =>
  ({ member: { id: "m1", fullName }, ...fields }) as OpportunityDto

describe("differentContact", () => {
  it.each([
    ["Sami Ben Ali", "Sami Ben Ali", null],
    ["  sami  ben ali ", "Sami Ben Ali", null],
    ["Leila Ben Ali", "Sami Ben Ali", "Leila Ben Ali"],
    [null, "Sami Ben Ali", null],
  ])("name %j for member %j -> %j", (contactName, fullName, expected) => {
    expect(differentContact(lead({ contactName }, fullName)).name).toBe(expected)
  })

  // The member summary carries no phone, so a typed one cannot be compared.
  it.each([
    ["+216 22 222 222", "+216 22 222 222"],
    ["   ", null],
    [null, null],
    [undefined, null],
  ])("phone %j -> %j", (contactPhone, expected) => {
    expect(differentContact(lead({ contactPhone })).phone).toBe(expected)
  })
})
