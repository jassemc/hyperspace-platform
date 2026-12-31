import { expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"
import { refreshBilling } from "./refresh"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

it("reads the lists again that show a document or what is billed", () => {
  refreshBilling()
  for (const path of ["/today", "/billing/invoices", "/billing/tickets", "/billing/charges", "/booking/bookings"]) {
    expect(revalidatePath).toHaveBeenCalledWith(path)
  }
})
