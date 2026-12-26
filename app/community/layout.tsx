import type { ReactNode } from "react"
import { StaffShell } from "@/components/shell/staff-shell"

export default function CommunityLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <StaffShell>{children}</StaffShell>
}
