import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { toast } from "sonner"
import type { BookingDto } from "@/lib/service/HsService"
import { confirmBookingAction } from "./actions"
import { useBookingMutations } from "./use-booking-mutations"

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("./actions", () => ({
  arrivalAction: vi.fn(),
  bringBackAction: vi.fn(),
  cancelBookingAction: vi.fn(),
  confirmBookingAction: vi.fn(),
  markNoShowAction: vi.fn(),
  setBookingCreditsAction: vi.fn(),
  undoNoShowAction: vi.fn(),
}))

it("says so when no answer comes back, and tells the next try", async () => {
  vi.mocked(confirmBookingAction).mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue({ success: true })
  let mutations: ReturnType<typeof useBookingMutations> | undefined
  const Holder = () => {
    mutations = useBookingMutations({ id: "b", status: "pending", startsAt: "2027-02-01T09:00:00Z" } as BookingDto)
    return null
  }
  renderToStaticMarkup(<Holder />)

  expect(await mutations?.confirm()).toBe(false)
  expect(toast.error).toHaveBeenCalledWith("No answer came back, so this may or may not be saved. Look at the booking before you try again.")
  expect(await mutations?.confirm()).toBe(true)
  expect(vi.mocked(confirmBookingAction).mock.calls.map(([previous]) => previous.unsure)).toEqual([false, true])
})
