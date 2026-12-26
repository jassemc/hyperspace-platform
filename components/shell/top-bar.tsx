"use client"

import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { GlobalSearch } from "./global-search"
import { QuickActions } from "./quick-actions"

export function TopBar() {
  // Today's blue board starts at the top of the page, so the bar is part of it.
  const sky = usePathname() === "/today"

  return (
    <header className={cn("flex h-20 shrink-0 items-center gap-2.5 px-4 md:px-8", sky && "bg-primary")}>
      <GlobalSearch sky={sky} />
      <div className="hidden md:block">
        <QuickActions tone={sky ? "sky" : "plain"} />
      </div>
    </header>
  )
}
