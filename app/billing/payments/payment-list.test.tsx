import type { ReactNode } from "react"
import { expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import type { PaymentListItemDto } from "@/lib/service/HsService"
import { PaymentList } from "./payment-list"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/billing/payments",
}))
vi.mock("./actions", () => ({}))
// A closed menu draws none of its items, so these draw them in place.
vi.mock("@/components/record/record-menu", () => ({
  RecordMenu: ({ label, children }: { label: string; children: ReactNode }) => <div aria-label={`Open actions for ${label}`}>{children}</div>,
}))
vi.mock("@/components/ui/dropdown-menu", async (original) => ({
  ...(await original<object>()),
  DropdownMenuItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

it("names a ticket under Document, not under Invoice", () => {
  const html = draw({})
  expect(html).toContain(">Document</th>")
  expect(html).toContain('placeholder="Customer, document or reference"')
  expect(html).toContain("T-2027-0001")
})

function draw(fields: Partial<PaymentListItemDto>) {
  const payment = {
    id: "p-1", kind: "payment", amount: 119, method: "cash", reference: null, paidAt: "2027-01-05T10:00:00Z", recordedBy: null,
    customer: { id: "m-1", kind: "member", name: "Person One" }, invoice: { id: "t-1", number: "T-2027-0001" }, editable: false, ...fields,
  } as unknown as PaymentListItemDto
  return renderToStaticMarkup(
    <PaymentList
      payments={[payment]}
      narrowed={false}
      period={{ from: "2027-01-05", to: "2027-01-05" }}
      today="2027-01-05"
      timeZone="Africa/Tunis"
    />,
  )
}

it("offers to correct or remove a payment that can be, and nothing on a receipt's", () => {
  const html = draw({ editable: true, invoice: { id: "i-1", number: "HS-2027-0042" } })
  expect(html).toContain("Open actions for the payment of 119 TND on HS-2027-0042")
  expect(html).toContain("Correct")
  expect(html).toContain("Remove")
  expect(draw({ editable: false })).not.toContain("Open actions for")
})
