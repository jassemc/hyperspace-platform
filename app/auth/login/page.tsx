import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { Logo } from "@/components/logo"
import { nextPath } from "@/lib/auth/next-path"
import { createClient } from "@/lib/supabase/server"
import { HyperspaceView } from "./hyperspace-view"
import { LoginForm } from "./login-form"
import { Spacewalker } from "./spacewalker"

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
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative isolate flex flex-col gap-6 overflow-x-clip p-5 md:p-10">
        <HyperspaceView />
        <div role="img" aria-label="Hyperspace" className="flex justify-center lg:justify-start">
          <Logo />
        </div>
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">
            <h1 className="text-center text-3xl font-bold tracking-tight text-balance md:text-4xl">
              Welcome back, {/* Two lines wherever one would leave the astronaut no room. */}
              <br className="md:hidden lg:block xl:hidden" />
              <span className="relative inline-block">
                spacewalker
                <Spacewalker />
              </span>
            </h1>
            <p className="mt-3 text-center text-muted-foreground">Enter your email and password to come aboard.</p>
            {expired && (
              <p role="status" className="mt-6 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                Your session has expired. Please log in again.
              </p>
            )}
            <div className="mt-8 md:mt-10">
              <LoginForm next={next} />
            </div>
          </div>
        </main>
        <footer className="text-center text-sm text-muted-foreground lg:text-left">
          Copyright © {new Date().getFullYear()} Hyperspace
        </footer>
      </div>
      <div className="relative m-5 hidden overflow-hidden rounded-2xl bg-muted lg:ml-0 lg:block">
        <Image
          src="/login-photo.jpg"
          alt=""
          fill
          priority
          // As wide as its half, or wider when the height decides: the photo is 3 by 2.
          sizes="(min-width: 64rem) max(50vw, 150vh), 1px"
          className="object-cover object-right"
        />
      </div>
    </div>
  )
}
