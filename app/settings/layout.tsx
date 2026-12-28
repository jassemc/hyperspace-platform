import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"
import { SettingsTabs } from "./settings-tabs"

export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <StaffShell>
      <SettingsTabs />
      {children}
    </StaffShell>
  )
}
