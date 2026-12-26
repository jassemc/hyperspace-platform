"use client"

import { Suspense, use, useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { LogoutButton } from "@/components/logout-button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { AppUser } from "@/lib/auth/user"
import { activeUrl, navigation, phoneTabs, type NavGroup } from "@/lib/navigation-config"
import { cn } from "@/lib/utils"
import { QuickActions } from "./quick-actions"

interface MainNavProps {
  user: AppUser
  admin: Promise<boolean>
  /** What waits behind an entry, by its URL. */
  badges: Record<string, ReactNode>
}

const row =
  "flex min-h-9.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground"

// Links here do not prefetch: that renders the other section's whole shell, badge
// counts included, and the API allows about 100 requests a minute for everyone.
function Logo() {
  return (
    <Link href="/today" prefetch={false} aria-label="Hyperspace, go to Today" className="flex items-center gap-2.5 px-2.5 text-lg tracking-tight">
      <svg width="34" height="38" viewBox="0 0 34 38" aria-hidden="true">
        <path d="M17 2 32 10.5v17L17 36 2 27.5v-17Z" fill="#fff" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M19 10l1.9 4.1 4.4.5-3.2 3.1.8 4.4L19 20l-3.9 2.1.8-4.4-3.2-3.1 4.4-.5z" fill="currentColor" />
        <path d="M14 22l-3 6M18 22.5l-3 6M22 23l-2 5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span>
        <b className="font-extrabold">Hyper</b>
        <span className="font-extralight">space</span>
      </span>
    </Link>
  )
}

function AdminOnly({ admin, children }: Readonly<{ admin: Promise<boolean>; children: ReactNode }>) {
  return use(admin) ? children : null
}

function Group({
  group,
  active,
  admin,
  badges,
}: Readonly<{ group: NavGroup; active?: string } & Pick<MainNavProps, "admin" | "badges">>) {
  const here = group.items.some((item) => item.url === active)
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = !group.collapsed || (toggled ?? here)

  return (
    <div className="flex flex-col gap-0.5">
      {group.collapsed ? (
        <button type="button" className={row} aria-expanded={open} onClick={() => setToggled(!open)}>
          {group.title}
          <ChevronDown aria-hidden="true" className={cn("size-4.5 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      ) : (
        group.title && <div className="px-2.5 pb-0.5 text-sm text-muted-foreground">{group.title}</div>
      )}
      {open &&
        group.items.map((item) => {
          const link = (
            <Link
              key={item.url}
              href={item.url}
              prefetch={false}
              aria-current={item.url === active ? "page" : undefined}
              className={cn(row, group.collapsed && "pl-5", item.url === active && "bg-accent font-extrabold")}
            >
              {item.title}
              {badges[item.url]}
            </Link>
          )
          return item.adminOnly ? (
            <Suspense key={item.url} fallback={null}>
              <AdminOnly admin={admin}>{link}</AdminOnly>
            </Suspense>
          ) : (
            link
          )
        })}
    </div>
  )
}

export function MainNav({ user, admin, badges }: Readonly<MainNavProps>) {
  const active = activeUrl(usePathname())

  return (
    <div className="flex min-h-full flex-col gap-5 px-3 py-5.5">
      <Logo />
      <nav aria-label="Main" className="flex flex-col gap-5">
        {navigation.map((group) => (
          <Group key={group.title ?? "daily"} group={group} active={active} admin={admin} badges={badges} />
        ))}
      </nav>
      <div className="mt-auto border-t pt-3">
        <div className="px-2.5 text-sm font-bold wrap-anywhere">{user.name}</div>
        <div className="px-2.5 text-sm text-muted-foreground wrap-anywhere">
          {user.email}
        </div>
        <LogoutButton className={cn(row, "mt-1")} />
      </div>
    </div>
  )
}

/** The bottom bar on a phone. More opens the whole menu. */
export function PhoneNav(props: Readonly<MainNavProps>) {
  const pathname = usePathname()
  const active = activeUrl(pathname)
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])

  const tab =
    "flex min-h-14 flex-1 items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
  const inTabs = phoneTabs.some((item) => item.url === active)

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-foreground bg-background md:hidden">
        {phoneTabs.map((item) => (
          <Link
            key={item.url}
            href={item.url}
            prefetch={false}
            aria-current={item.url === active ? "page" : undefined}
            className={cn(tab, item.url === active ? "font-extrabold" : "font-medium")}
          >
            {item.title}
            {props.badges[item.url]}
          </Link>
        ))}
        <button
          type="button"
          className={cn(tab, inTabs ? "font-medium" : "font-extrabold")}
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          More
        </button>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="overflow-y-auto md:hidden">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Every page, and your account</SheetDescription>
          <div className="px-4 pt-14">
            <QuickActions tone="phone" />
          </div>
          <MainNav {...props} />
        </SheetContent>
      </Sheet>
    </>
  )
}
