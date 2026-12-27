import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { nextPath } from "@/lib/auth/next-path"
import { createClient } from "@/lib/supabase/server"
import { LoginForm } from "./login-form"

export const metadata: Metadata = { title: "Login" }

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
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 font-medium md:justify-start">
          {/* The logo is a little taller than its box. */}
          <span className="flex size-6 items-center justify-center">
            <Image src="/logo.png" alt="" width={24} height={24} className="object-contain" />
          </span>
          Hyperspace
        </div>
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs space-y-4">
            {expired && (
              <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                Your session has expired. Please sign in again.
              </p>
            )}
            <LoginForm next={next} />
          </div>
        </main>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <Image
          src="/login-photo.jpg"
          alt=""
          fill
          priority
          // As wide as its half, or wider when the height decides: the photo is 3 by 2.
          sizes="(min-width: 64rem) max(50vw, 150vh), 1px"
          className="object-cover object-right dark:brightness-[0.2] dark:grayscale"
        />
      </div>
    </div>
  )
}
