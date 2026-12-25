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

  it.each([
    ["+216 20 123 456", "20123456", null],
    ["0021620123456", "20123456", null],
    ["20123456", "+216 20 123 456", null],
    ["20 123 456", "0021620123456", null],
    ["+216 22 222 222", "20123456", "+216 22 222 222"],
    ["+33 6 12 34 56 78", "20123456", "+33 6 12 34 56 78"],
    ["+216 22 222 222", null, "+216 22 222 222"],
    ["   ", "20123456", null],
    [null, "20123456", null],
    [undefined, null, null],
  ])("phone %j for member %j -> %j", (contactPhone, phone, expected) => {
    const opportunity = lead({ contactPhone })
    opportunity.member.phone = phone
    expect(differentContact(opportunity).phone).toBe(expected)
  })
})
