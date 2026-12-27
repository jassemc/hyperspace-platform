import type { ReactNode } from "react"
import Image from "next/image"
import { hexagon } from "@/components/hexagon"
import { Logo } from "@/components/logo"
import { cn } from "@/lib/utils"

/** Everything before the menu: one question on the left, the space itself on the right. */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 md:px-10 md:py-8">
        <Logo />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col pt-12 pb-10 md:justify-center md:pt-0">{children}</main>
      </div>
      <div aria-hidden="true" className="hidden place-items-center overflow-hidden bg-primary p-10 lg:grid">
        <div className={cn("relative aspect-[0.866] w-full max-w-[min(34rem,72svh)]", hexagon)}>
          <Image src="/login.jpg" alt="" fill priority sizes="(min-width: 64rem) 34rem, 1px" className="object-cover object-[4%_50%]" />
        </div>
      </div>
    </div>
  )
}
