import type { ReactNode } from "react"

export function AuthHeading({ title, children }: Readonly<{ title: string; children?: ReactNode }>) {
  return (
    <div className="mb-6 grid gap-2">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children && <div className="grid gap-3 text-muted-foreground">{children}</div>}
    </div>
  )
}

export const textLink =
  "inline-flex min-h-11 items-center self-start font-bold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"
