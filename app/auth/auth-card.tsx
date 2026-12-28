import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** One card in the middle of the page. */
export function AuthPage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}

export function AuthCard({ title, description, children }: Readonly<{ title: string; description?: ReactNode; children: ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl" role="heading" aria-level={1}>
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function AuthError({ children }: Readonly<{ children: string | null }>) {
  return children && <p role="alert" className="text-sm text-red-500">{children}</p>
}
