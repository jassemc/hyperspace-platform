import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { getLookUpDiscountCode } from "@/lib/service"
import type { DiscountCodeDto, DiscountDto, VoucherDto } from "@/lib/service/HsService"
import { addedWords, codeProblem, findCode, VoucherField } from "./voucher-field"

vi.mock("@/lib/service", () => ({ getLookUpDiscountCode: vi.fn() }))

const voucher = (over: Partial<VoucherDto> = {}) => ({ id: "v-1", code: "K7PM-4XQ2", kind: "plan", state: "open", ...over }) as VoucherDto
const discount = (over: Partial<DiscountDto> = {}) => ({ id: "d-1", code: "STUDENT", kind: "plan", ...over }) as DiscountDto
const answer = (over: Partial<DiscountCodeDto>): DiscountCodeDto => ({ type: "voucher", usable: true, reason: null, discount: null, voucher: null, ...over })
const unusable = (reason: DiscountCodeDto["reason"], over: Partial<VoucherDto> = {}) => answer({ usable: false, reason, voucher: voucher(over) })
const ofDiscount = (reason: DiscountCodeDto["reason"], over: Partial<DiscountDto> = {}) =>
  answer({ type: "discount", usable: reason === null, reason, discount: discount(over) })

describe("codeProblem", () => {
  it.each<[string, DiscountCodeDto, "plan" | "resource_rate"]>([
    ["This code does not exist.", answer({ type: "unknown", usable: false }), "plan"],
    ["This voucher was used on 3 Jan 2027.", unusable("used", { usedAt: "2027-01-03T10:00:00Z" }), "plan"],
    ["This voucher was over on 31 Mar 2027.", unusable("expired", { validUntil: "2027-03-31" }), "plan"],
    ["This voucher was cancelled.", unusable("cancelled"), "plan"],
    ["This voucher is for a room, not for a membership.", answer({ voucher: voucher({ kind: "resource_rate" }) }), "plan"],
    ["This voucher is for a membership, not for a room.", answer({ voucher: voucher() }), "resource_rate"],
    ["STUDENT cannot be given any more.", ofDiscount("archived"), "plan"],
    ["STUDENT cannot be given any more.", ofDiscount("ended"), "plan"],
    ["STUDENT cannot be given before 1 Feb 2027.", ofDiscount("not_started", { validFrom: "2027-02-01" }), "plan"],
    ["STUDENT is for a membership, not for a room.", ofDiscount(null), "resource_rate"],
  ])("says: %s", (words, given, kind) => {
    expect(codeProblem(given, kind)).toBe(words)
  })

  it("counts the day a voucher was used in Tunis", () => {
    expect(codeProblem(unusable("used", { usedAt: "2027-01-02T23:30:00Z" }), "plan")).toBe("This voucher was used on 3 Jan 2027.")
  })

  it("has nothing against one that can be used, nor against a room discount for a membership", () => {
    expect(codeProblem(answer({ voucher: voucher() }), "plan")).toBeNull()
    expect(codeProblem(answer({ voucher: voucher({ kind: "resource_rate" }) }), "resource_rate")).toBeNull()
    expect(codeProblem(ofDiscount(null, { kind: "resource_rate" }), "plan")).toBeNull()
  })
})

describe("findCode", () => {
  const asked = vi.mocked(getLookUpDiscountCode)
  beforeEach(() => {
    asked.mockReset()
  })

  it("finds the voucher or the discount of a code, typed in any way", async () => {
    asked.mockResolvedValueOnce(answer({ voucher: voucher() })).mockResolvedValueOnce(ofDiscount(null))
    expect(await findCode(" k7pm 4xq2 ", "plan")).toEqual({ voucher: voucher() })
    expect(asked).toHaveBeenLastCalledWith("k7pm%204xq2")
    expect(await findCode("student", "plan")).toEqual({ discount: discount() })
  })

  it("says why there is nothing to add", async () => {
    asked.mockResolvedValue(unusable("cancelled"))
    expect(await findCode("K7PM-4XQ2", "plan")).toEqual({ problem: "This voucher was cancelled." })
  })

  it("takes a used voucher back from the planned change that this one replaces", async () => {
    asked.mockResolvedValue(unusable("used", { usedAt: "2027-01-03T10:00:00Z" }))
    expect(await findCode("K7PM-4XQ2", "plan", ["K7PM-4XQ2"])).toMatchObject({ voucher: { id: "v-1" } })
    expect(await findCode("K7PM-4XQ2", "plan", ["AAAA-BBBB"])).toEqual({ problem: "This voucher was used on 3 Jan 2027." })
  })

  it.each([new Error("timeout"), new HttpError("x", 502, { type: "x", detail: "x" })])("asks to try again when there is no answer: %s", async (error) => {
    asked.mockRejectedValue(error)
    expect(await findCode("K7PM-4XQ2", "plan")).toEqual({ problem: "The code could not be checked. Try again." })
  })
})

describe("addedWords", () => {
  it("names what was added, and nothing that the form refused", () => {
    expect(addedWords({ voucher: voucher() }, true)).toBe("Voucher K7PM-4XQ2 added.")
    expect(addedWords({ discount: discount() }, true)).toBe("STUDENT added.")
    expect(addedWords({ voucher: voucher() }, false)).toBe("")
  })
})

describe("VoucherField", () => {
  const html = (message: string | null) =>
    renderToStaticMarkup(<VoucherField kind="plan" onFound={vi.fn()} onDiscount={vi.fn()} message={message} />)

  it("asks for a code and adds it without sending the form", () => {
    expect(html(null)).toContain("Voucher or discount code")
    expect(html(null)).toMatch(/<button[^>]*type="button"[^>]*>Add<\/button>/)
  })

  it("says what the form has against the code", () => {
    expect(html("STUDENT is not for this plan.")).toContain("STUDENT is not for this plan.")
    expect(html("STUDENT is not for this plan.")).toContain('aria-invalid="true"')
    expect(html(null)).not.toContain('aria-invalid="true"')
  })
})
