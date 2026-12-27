import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { nextPath } from "@/lib/auth/next-path"
import { createClient } from "@/lib/supabase/server"
import { AuthHeading } from "../auth-heading"
import { LoginForm } from "./login-form"

export const metadata: Metadata = { title: "Log in" }

export default async function LoginPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const params = await searchParams
  const next = nextPath(params.next)
  const expired = params.reason === "expired"

  // An expired session can still look fine here while the API refuses it, and
  // sending it back to Today would go round in a circle.
  if (!expired) {
    const { data } = await (await createClient()).auth.getClaims()
    if (data?.claims) redirect(next)
  }

  return (
    <>
      <AuthHeading title="Log in">
        <p>Enter your email and password to open the staff app.</p>
      </AuthHeading>
      {expired && (
        <p role="status" className="mb-6 rounded-lg bg-waiting px-4 py-3 font-semibold">
          You were logged out because some time has passed. Log in again to go on.
        </p>
      )}
      <LoginForm next={next} />
    </>
  )
}
