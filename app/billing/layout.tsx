import type { ReactNode } from "react"
import { PageTabs } from "@/components/shell/page-tabs"
import { StaffShell } from "@/components/shell/staff-shell"
import { DOCUMENTS } from "@/lib/navigation-config"

export default function BillingLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <StaffShell>
      <PageTabs label="Invoices and receipts" pages={DOCUMENTS} />
      {children}
    </StaffShell>
  )
}
