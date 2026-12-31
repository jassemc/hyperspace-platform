import { describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { UnfinishedSale } from "./unfinished-sale"

// The real dialog needs a browser.
vi.mock("@/components/form/form-dialog", () => ({
  FormDialog: ({ title, description, aside, children }: Record<string, ReactNode>) => (
    <>{title}{description}{children}{aside}</>
  ),
}))

describe("UnfinishedSale", () => {
  it("names what is left and links to it, without a way to save again", () => {
    const html = renderToStaticMarkup(
      <UnfinishedSale
        title="Membership created, but not finished"
        description="Do not create it again."
        unfinished={[{ step: "payment", reason: "Do it by hand." }]}
        link={{ href: "/community/memberships/ms-1", label: "Open the membership" }}
        onClose={() => {}}
      />
    )
    expect(html).toContain("Membership created, but not finished")
    expect(html).toContain("The payment was not recorded. Do it by hand.")
    expect(html).toContain('href="/community/memberships/ms-1"')
    expect(html).not.toContain("<button")
  })
})
