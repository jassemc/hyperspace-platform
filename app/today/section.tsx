import type { ReactNode } from "react"

export const LOAD_FAILED = "Could not load this list. Reload to try again."

export function SectionTitle({ children }: Readonly<{ children: ReactNode }>) {
  return <h2 className="text-[1.375rem] leading-tight font-extrabold tracking-tight">{children}</h2>
}
