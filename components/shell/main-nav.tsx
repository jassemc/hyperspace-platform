"use client"

import { createContext, Suspense, use, useEffect, useId, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { Logo } from "@/components/logo"
import { LogoutButton } from "@/components/logout-button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { AppUser } from "@/lib/auth/user"
import { activeUrl, isOpen, isWithin, navigation, phoneTabs, roomTypeUrl, ROOMS_URL, type NavGroup, type NavItem } from "@/lib/navigation-config"
import type { RoomType } from "@/lib/room-types"
import { cn } from "@/lib/utils"
import { Going, useMarked } from "./going"
import { QuickActions } from "./quick-actions"
import { useChosenSections } from "./use-chosen-sections"

interface MainNavProps {
  user: AppUser
  admin: Promise<boolean>
  /** Null when they could not be loaded; the menu then has one entry for all rooms. */
  roomTypes: Promise<RoomType[] | null>
  /** What waits behind an entry, by its URL, or in a whole section, by its title. */
  badges: Record<string, ReactNode>
}

const row =
  "flex min-h-9.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground"

const Marked = createContext<ReturnType<typeof useMarked>>({ marked: undefined, onGoing: () => {} })

// Links here do not prefetch: that renders the other section's whole shell, badge
// counts included, and the API allows about 100 requests a minute for everyone.
function HomeLink() {
  return (
    <Link href="/today" prefetch={false} aria-label="Hyperspace, go to Today" className="flex items-center gap-2.5 px-2.5">
      <Logo />
      {/* Heavy and light, as in the logo. */}
      <span className="text-2xl leading-none font-extrabold tracking-[-0.03em]">
        Hyper<span className="font-extralight">space</span>
      </span>
    </Link>
  )
}

function AdminOnly({ admin, children }: Readonly<{ admin: Promise<boolean>; children: ReactNode }>) {
  return use(admin) ? children : null
}

function NavLink({ item, active, badge, className }: Readonly<{ item: NavItem; active?: string; badge?: ReactNode; className?: string }>) {
  const { marked, onGoing } = use(Marked)
  return (
    <Link
      href={item.url}
      prefetch={false}
      aria-current={item.url === active ? "page" : undefined}
      className={cn(row, className, item.url === marked && "bg-accent font-extrabold")}
    >
      <Going url={item.url} onGoing={onGoing} />
      {item.title}
      {badge}
    </Link>
  )
}

/** An entry for each room type, or for all rooms while there is no type to show. */
function RoomTypeLinks({
  roomTypes,
  active,
  all,
}: Readonly<Pick<MainNavProps, "roomTypes"> & { active?: string; all: ReactNode }>) {
  const types = use(roomTypes)
  if (!types?.length) return all
  return types.map(({ id, slug, name }) => (
    <NavLink key={id} item={{ title: name, url: roomTypeUrl(slug) }} active={active} className="pl-5" />
  ))
}

function Group({
  group,
  active,
  admin,
  roomTypes,
  badges,
}: Readonly<{ group: NavGroup; active?: string } & Pick<MainNavProps, "admin" | "roomTypes" | "badges">>) {
  const { chosen, choose } = useChosenSections()
  const listId = useId()
  const { title, items } = group
  const open = isOpen(group, active, chosen)

  return (
    <div className="flex flex-col gap-0.5">
      {title && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => choose(title, !open)}
          className={cn(row, "cursor-pointer font-bold", !open && isWithin(group, active) && "bg-accent font-extrabold")}
        >
          {title}
          <span className="flex items-center gap-1.5">
            {/* What waits inside must not go unseen. */}
            {!open && badges[title]}
            <ChevronDown aria-hidden className={cn("size-4.5 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
          </span>
        </button>
      )}
      <div id={listId} hidden={!open} className={cn("flex-col gap-0.5", open && "flex")}>
        {items.map((item) => {
          const link = <NavLink key={item.url} item={item} active={active} badge={badges[item.url]} className={title && "pl-5"} />
          if (item.url === ROOMS_URL) {
            return (
              <Suspense key={item.url} fallback={null}>
                <RoomTypeLinks roomTypes={roomTypes} active={active} all={link} />
              </Suspense>
            )
          }
          return item.adminOnly ? (
            <Suspense key={item.url} fallback={null}>
              <AdminOnly admin={admin}>{link}</AdminOnly>
            </Suspense>
          ) : (
            link
          )
        })}
      </div>
    </div>
  )
}

/** The menu entry of this page; the rooms of one type have an entry of their own. */
function useActiveUrl() {
  return activeUrl(usePathname(), useSearchParams().get("type"))
}

export function MainNav({ user, admin, roomTypes, badges }: Readonly<MainNavProps>) {
  const active = useActiveUrl()
  const entries = useMarked(active)

  return (
    <div className="flex min-h-full flex-col gap-5 px-3 py-5.5">
      <HomeLink />
      <nav aria-label="Main" className="flex flex-col gap-3">
        <Marked value={entries}>
          {navigation.map((group) => (
            <Group key={group.items[0].url} group={group} active={active} admin={admin} roomTypes={roomTypes} badges={badges} />
          ))}
        </Marked>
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
  const active = useActiveUrl()
  const { marked, onGoing } = useMarked(active)
  const [open, setOpen] = useState(false)

  // From one room type to another only the entry changes, not the path.
  useEffect(() => setOpen(false), [pathname, active])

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
            className={cn(tab, item.url === marked ? "font-extrabold" : "font-medium")}
          >
            <Going url={item.url} onGoing={onGoing} />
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
