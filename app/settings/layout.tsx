import type { ReactNode } from "react"
import { PageTabs } from "@/components/shell/page-tabs"
import { StaffShell } from "@/components/shell/staff-shell"
import { CATALOG } from "@/lib/navigation-config"

export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <StaffShell>
      <PageTabs label="Catalog" pages={CATALOG} />
      {children}
    </StaffShell>
  )
}
