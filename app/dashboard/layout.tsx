import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <StaffShell>{children}</StaffShell>
}
