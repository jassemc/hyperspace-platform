import type { ReactNode } from "react"
import { LogoutButton } from "@/components/logout-button"
import { createClient } from "@/lib/supabase/server"

/** Logged in, but the API shows nothing. Names the account: on a shared computer it may be someone else's. */
export async function SignedInPage({ title, problem, children }: Readonly<{ title: string; problem: string; children: ReactNode }>) {
  const { data } = await (await createClient()).auth.getClaims()
  const email = data?.claims.email
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">
        You are signed in{email && <> as <span className="wrap-anywhere">{email}</span></>}, but {problem}
      </p>
      <p className="text-muted-foreground">Signing in again will not change this.</p>
      <p className="text-muted-foreground">{children}</p>
      <div className="flex items-center gap-3 pt-2">
        {/* A full load, so that nothing remembered from before is shown. */}
        <a href="/today" className="text-sm underline underline-offset-4">
          Try again
        </a>
        <LogoutButton />
      </div>
    </main>
  )
}
