import type { ReactNode } from "react"
import { PageTitle } from "@/components/page-title"

export function AuthHeading({ title, children }: Readonly<{ title: string; children?: ReactNode }>) {
  return (
    <div className="mb-8 grid gap-4">
      <PageTitle>{title}</PageTitle>
      {children && <div className="grid gap-3 text-lg text-muted-foreground">{children}</div>}
    </div>
  )
}

export const textLink =
  "inline-flex min-h-11 items-center self-start font-bold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"
