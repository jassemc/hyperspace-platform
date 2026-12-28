"use client"

import { useEffect, useRef, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { SETTINGS_TABS, tabOf } from "./tabs"

/** On a phone it can be wider than the screen, so the open entry is brought into sight. */
function Row({ open, className, children }: Readonly<{ open: string; className: string; children: ReactNode }>) {
  const row = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const list = row.current
    const entry = list?.querySelector<HTMLElement>("[aria-current]")
    if (!list || !entry) return
    list.scrollLeft = entry.offsetLeft - (list.clientWidth - entry.offsetWidth) / 2
  }, [open])
  return (
    <ul ref={row} className={cn("relative flex overflow-x-auto", className)}>
      {children}
    </ul>
  )
}

/** The row of tabs above each settings page, and the lists of Catalog under it. */
export function SettingsTabs() {
  const pathname = usePathname()
  const open = tabOf(pathname)

  if (!open) return null
  return (
    <div className="grid gap-4 pt-2">
      <nav aria-label="Settings" className="mx-4 min-w-0 border-b">
        <Row open={open.url} className="gap-5">
          {SETTINGS_TABS.map((tab) => (
            <li key={tab.url} className="shrink-0">
              <Link
                href={tab.url}
                prefetch={false}
                aria-current={tab === open ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center border-b-2 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
                  tab === open ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </Row>
      </nav>
      {open.pages && (
        <nav aria-label={open.label} className="min-w-0 px-4">
          <Row open={pathname} className="gap-1">
            {open.pages.map(({ label, url }) => (
              <li key={url} className="shrink-0">
                <Link
                  href={url}
                  prefetch={false}
                  aria-current={url === pathname ? "page" : undefined}
                  className="flex min-h-11 items-center rounded-lg px-3 font-medium whitespace-nowrap text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground aria-[current]:bg-secondary aria-[current]:font-bold aria-[current]:text-primary"
                >
                  {label}
                </Link>
              </li>
            ))}
          </Row>
        </nav>
      )}
    </div>
  )
}
