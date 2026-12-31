import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import type { ChargeDto } from "@/lib/service/HsService"
import { ChargeTable } from "./charge-table"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/billing/charges",
}))
vi.mock("./actions", () => ({}))
vi.mock("@/components/form/customer-search", () => ({}))
// A closed menu draws none of its items, so these draw them in place.
vi.mock("@/components/record/record-menu", () => ({
  RecordMenu: ({ label, children }: { label: string; children: ReactNode }) => <div aria-label={`Open actions for ${label}`}>{children}</div>,
}))
vi.mock("@/components/ui/dropdown-menu", async (original) => ({
  ...(await original<object>()),
  DropdownMenuItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

const charge = (fields: Partial<ChargeDto>) =>
  ({ id: "c-1", kind: "one_off", description: "Printing", amountHt: 10, vatRate: 19, vat: 1.9, invoiceId: null, editable: true, createdAt: "2027-01-05T09:00:00Z", ...fields }) as ChargeDto
const draw = (data: ChargeDto[], hideCustomer = false) => renderToStaticMarkup(<ChargeTable data={data} hideCustomer={hideCustomer} />)

it.each([false, true])("offers to change and delete a charge added by hand, without its customer: %s", (hideCustomer) => {
  const html = draw([charge({})], hideCustomer)
  expect(html).toContain("Open actions for Printing")
  expect(html).toContain("Edit")
  expect(html).toContain("Delete")
})

it("offers nothing on any other charge", () => {
  expect(draw([charge({ editable: false, description: "Room" })])).not.toContain("Open actions for")
})
