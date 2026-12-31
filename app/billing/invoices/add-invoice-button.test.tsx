import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { AddInvoiceButton } from "./add-invoice-button"

vi.mock("./add-invoice-form", () => ({ AddInvoiceForm: () => null }))

describe("AddInvoiceButton", () => {
  it("is named after the document it starts on", () => {
    expect(renderToStaticMarkup(<AddInvoiceButton />)).toContain("New invoice")
    expect(renderToStaticMarkup(<AddInvoiceButton startsOn="ticket" />)).toContain("New receipt")
  })
})
