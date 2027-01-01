"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Going, useMarked } from "./going"

/** The lists that share one menu entry, as tabs. Nothing on the other pages. */
export function PageTabs({
  label,
  pages,
}: Readonly<{ label: string; pages: readonly { title: string; url: string }[] }>) {
  const pathname = usePathname()
  const { marked, onGoing } = useMarked(pathname)

  // On a phone the row can be wider than the screen: bring the open list into it.
  const row = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const list = row.current
    const entry = list?.querySelector<HTMLElement>("[aria-current]")
    if (!list || !entry) return
    list.scrollLeft = entry.offsetLeft - (list.clientWidth - entry.offsetWidth) / 2
  }, [pathname])

  if (!pages.some(({ url }) => url === pathname)) return null
  return (
    <nav aria-label={label} className="mx-4 mt-2 min-w-0 border-b">
      <ul ref={row} className="relative flex gap-5 overflow-x-auto">
        {pages.map(({ title, url }) => (
          <li key={url} className="shrink-0">
            <Link
              href={url}
              prefetch={false}
              aria-current={url === pathname ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center border-b-2 font-medium whitespace-nowrap hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
                url === marked ? "border-primary text-foreground" : "border-transparent text-muted-foreground",
              )}
            >
              <Going url={url} onGoing={onGoing} />
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
