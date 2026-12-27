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
    // One name, composed and decomposed.
    ["Am\u00e9lie", "Ame\u0301lie", null],
    ["Amelie", "Am\u00e9lie", "Amelie"],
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
    ["n/a", null, "n/a"],
    ["n/a", "20123456", "n/a"],
    [" n/a ", "n/a", null],
    ["unknown", "n/a", "unknown"],
    ["\u0662\u0660\u0661\u0662\u0663\u0664\u0665\u0666", "20123456", null],
    ["\u0662\u0662\u0662\u0662\u0662\u0662\u0662\u0662", null, "\u0662\u0662\u0662\u0662\u0662\u0662\u0662\u0662"],
    ["\u0662\u0662\u0662\u0662\u0662\u0662\u0662\u0662", "20123456", "\u0662\u0662\u0662\u0662\u0662\u0662\u0662\u0662"],
    ["+216 (0) 20123456", "20123456", null],
    ["+33 (0)6 12 34 56 78", "+33612345678", null],
    ["(0)6 12 34 56 78", "0612345678", null],
  ])("phone %j for member %j -> %j", (contactPhone, phone, expected) => {
    const opportunity = lead({ contactPhone })
    opportunity.member.phone = phone
    expect(differentContact(opportunity).phone).toBe(expected)
  })

  it.each([
    ["  Acme SARL ", "Acme SARL"],
    ["   ", null],
    [null, null],
    // A backend that does not send it yet.
    [undefined, null],
  ])("company %j -> %j", (contactCompany, expected) => {
    expect(differentContact(lead({ contactCompany })).company).toBe(expected)
  })
})
