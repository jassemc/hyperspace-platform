import type { ReactNode } from "react"

export const LOAD_FAILED = "Could not load this list. Reload to try again."

export function SectionTitle({ as: Heading = "h2", children }: Readonly<{ as?: "h2" | "h3"; children: ReactNode }>) {
  return <Heading className="text-[1.375rem] leading-tight font-extrabold tracking-tight">{children}</Heading>
}
