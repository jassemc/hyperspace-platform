import type { ReactNode } from "react"
import Image from "next/image"
import { Logo } from "@/components/logo"

/** Everything before the menu: one question in a card, beside a photo of the space. */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-5 md:p-10">
        <div className="flex justify-center md:justify-start">
          <Logo />
        </div>
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">{children}</div>
        </main>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <Image src="/login.jpg" alt="" fill priority sizes="(min-width: 64rem) 50vw, 1px" className="object-cover object-[12%_50%]" />
      </div>
    </div>
  )
}
