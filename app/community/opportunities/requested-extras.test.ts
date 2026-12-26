import { describe, expect, it } from "vitest"
import { offeredExtras } from "./requested-extras"

const extra = (id: string, priceHt: number) => ({ id, name: id, priceHt, vatRate: 19 })

describe("offeredExtras", () => {
  it("keeps the price someone was promised, and an extra the plan no longer has", () => {
    const promised = [
      { extraId: "locker", name: "Locker", priceHt: 25, vatRate: 19 },
      { extraId: "gone", name: "Gone", priceHt: 5, vatRate: 19 },
    ]
    expect(offeredExtras([extra("locker", 30), extra("mail", 10)], promised)).toEqual([
      promised[0],
      promised[1],
      { extraId: "mail", name: "mail", priceHt: 10, vatRate: 19 },
    ])
  })
})
