import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"
import { CatalogTabs } from "./catalog-tabs"

export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <StaffShell>
      <CatalogTabs />
      {children}
    </StaffShell>
  )
}
