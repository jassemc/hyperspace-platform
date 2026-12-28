"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CATALOG } from "@/lib/navigation-config"

/** Switches between the lists of Catalog, which share one menu entry. Nothing on the other pages. */
export function CatalogTabs() {
  const pathname = usePathname()

  // On a phone the row can be wider than the screen: bring the open list into it.
  const row = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const list = row.current
    const entry = list?.querySelector<HTMLElement>("[aria-current]")
    if (!list || !entry) return
    list.scrollLeft = entry.offsetLeft - (list.clientWidth - entry.offsetWidth) / 2
  }, [pathname])

  if (!CATALOG.some(({ url }) => url === pathname)) return null
  return (
    <nav aria-label="Catalog" className="min-w-0 px-4 pt-2">
      <ul ref={row} className="relative flex gap-1 overflow-x-auto">
        {CATALOG.map(({ title, url }) => (
          <li key={url} className="shrink-0">
            <Link
              href={url}
              prefetch={false}
              aria-current={url === pathname ? "page" : undefined}
              className="flex min-h-11 items-center rounded-lg px-3 font-medium whitespace-nowrap text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground aria-[current]:bg-secondary aria-[current]:font-bold aria-[current]:text-primary"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
