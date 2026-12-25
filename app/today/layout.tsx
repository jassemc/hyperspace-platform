import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"

export default function TodayLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <StaffShell flush>{children}</StaffShell>
}
