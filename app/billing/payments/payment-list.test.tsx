import { expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import type { PaymentListItemDto } from "@/lib/service/HsService"
import { PaymentList } from "./payment-list"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/billing/payments",
}))

it("names a ticket under Document, not under Invoice", () => {
  const payment = {
    id: "p-1", kind: "payment", amount: 119, method: "cash", reference: null, paidAt: "2027-01-05T10:00:00Z", recordedBy: null,
    customer: { id: "m-1", kind: "member", name: "Person One" }, invoice: { id: "t-1", number: "T-2027-0001" },
  } as unknown as PaymentListItemDto
  const html = renderToStaticMarkup(
    <PaymentList
      payments={[payment]}
      narrowed={false}
      period={{ from: "2027-01-05", to: "2027-01-05" }}
      today="2027-01-05"
      timeZone="Africa/Tunis"
    />,
  )
  expect(html).toContain(">Document</th>")
  expect(html).toContain('placeholder="Customer, document or reference"')
  expect(html).toContain("T-2027-0001")
})
