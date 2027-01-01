import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { toast } from "sonner"
import type { MembershipDto } from "@/lib/service/HsService"
import { removeDiscountAction } from "./actions"
import { assignBlocker, useMembershipMutations } from "./use-membership-mutations"

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("./actions", () => ({
  cancelMembershipAction: vi.fn(),
  dropPlanChangeAction: vi.fn(),
  pauseMembershipAction: vi.fn(),
  removeDiscountAction: vi.fn(),
  renewMembershipAction: vi.fn(),
  resumeMembershipAction: vi.fn(),
}))

it("says so when no answer comes back", async () => {
  vi.mocked(removeDiscountAction).mockRejectedValue(new TypeError("Failed to fetch"))
  let mutations: ReturnType<typeof useMembershipMutations> | undefined
  const Holder = () => {
    mutations = useMembershipMutations({ id: "m1", name: "Full time" } as MembershipDto)
    return null
  }
  renderToStaticMarkup(<Holder />)

  expect(await mutations?.removeDiscount({ id: "row-1", code: "STUDENT" })).toBe(false)
  expect(toast.error).toHaveBeenCalledWith("No answer came back, so this may or may not be saved. Reload the page before you try again.")
})

it("lets staff give a room to everyone but an ended membership, as the API does", () => {
  const blocker = (status: string) => assignBlocker({ status } as MembershipDto)
  expect(["active", "pending", "paused"].map(blocker)).toEqual([null, null, null])
  expect(blocker("ended")).toBe("An ended membership cannot be given a room")
})
