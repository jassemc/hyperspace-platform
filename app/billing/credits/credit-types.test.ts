import { expect, it } from "vitest"
import type { PlanDto } from "@/lib/service/HsService"
import { creditTypes } from "./credit-types"

const plan = (...benefits: [string, string][]) =>
  ({ benefits: benefits.map(([benefitKind, benefitType]) => ({ benefitKind, benefitType })) }) as Pick<PlanDto, "benefits">

it("offers what the app spends and what plans give, each once", () => {
  expect(creditTypes([plan(["credit", "half_day"], ["credit", "printing"]), plan(["credit", "printing"])])).toEqual(["meeting_room", "half_day", "printing"])
})

it("leaves out what is not a credit", () => {
  expect(creditTypes([plan(["entitlement", "access_24_7"])])).toEqual(["meeting_room", "half_day"])
})
