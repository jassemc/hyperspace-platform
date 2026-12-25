import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"

export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <StaffShell>{children}</StaffShell>
}
