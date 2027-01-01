import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { returnMembershipDeposit } from "@/lib/service"
import { returnDepositAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ returnMembershipDeposit: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

describe("returnDepositAction", () => {
  beforeEach(() => vi.clearAllMocks())

  it("gives a part back and says where the new line waits", async () => {
    vi.mocked(returnMembershipDeposit).mockResolvedValue({
      charges: [{ companyId: "c1", memberId: null, amountHt: -300, vat: -57 }],
      returnedHt: 300,
      depositHeldHt: 900,
    } as never)

    expect(await returnDepositAction({}, form({ id: "m1", amountHt: "300", held: "1200" }))).toEqual({
      success: true,
      returnedTtc: 357,
      held: 900,
      chargesHref: "/community/companies/c1?tab=charges&status=uninvoiced",
    })
    expect(returnMembershipDeposit).toHaveBeenCalledWith("m1", { amountHt: 300 })
  })

  it("asks for everything held without naming the amount", async () => {
    vi.mocked(returnMembershipDeposit).mockResolvedValue({ charges: [], returnedHt: 1200, depositHeldHt: 0 } as never)

    await returnDepositAction({}, form({ id: "m1", amountHt: "1200", held: "1200" }))

    expect(returnMembershipDeposit).toHaveBeenCalledWith("m1", { amountHt: undefined })
  })

  it("refuses an amount that is not above zero before anything is sent", async () => {
    expect(await returnDepositAction({}, form({ id: "m1", amountHt: "0", held: "1200" }))).toEqual({
      success: false,
      error: "Type an amount above 0.",
    })
    expect(returnMembershipDeposit).not.toHaveBeenCalled()
  })

  it("passes the API's reason on by its code", async () => {
    vi.mocked(returnMembershipDeposit).mockRejectedValue(
      new HttpError("x", 409, { type: "deposit_return_exceeds_held", detail: "x" }),
    )
    expect(await returnDepositAction({}, form({ id: "m1", amountHt: "300", held: "1200" }))).toMatchObject({
      success: false,
      problemType: "deposit_return_exceeds_held",
    })
  })
})
