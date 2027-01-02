import { expect, it } from "vitest"
import type { DiscountDto } from "@/lib/service/HsService"
import { appliesTo } from "./discount-meta"

const discount = (over: Partial<DiscountDto>) =>
  ({ kind: "plan", appliesToAll: false, plans: [], resourceRates: [], ...over }) as DiscountDto

it("names the plans or the room prices, each name once", () => {
  const plans = [{ id: "a", name: "Orbit" }, { id: "b", name: "Comet" }]
  const resourceRates = [{ id: "1", name: "Hour" }, { id: "2", name: "Hour" }]
  expect(appliesTo(discount({ plans }))).toBe("Orbit, Comet")
  expect(appliesTo(discount({ kind: "resource_rate", resourceRates }))).toBe("Hour")
})

it("says when it is for all", () => {
  expect(appliesTo(discount({ appliesToAll: true }))).toBe("Every plan")
  expect(appliesTo(discount({ kind: "resource_rate", appliesToAll: true }))).toBe("Every room price")
})
