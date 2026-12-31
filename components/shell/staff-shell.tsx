import { Suspense, type ReactNode } from "react"
import { BillingDefaults } from "@/components/form/billing-defaults"
import { isAdmin } from "@/lib/auth/role"
import { getAuthenticatedUser } from "@/lib/auth/user"
import { businessSettings } from "@/lib/business-settings"
import { roomTypes } from "@/lib/room-types"
import { cn } from "@/lib/utils"
import { NewLeadsBadge, OperationsBadge, PendingBookingsBadge } from "./counts"
import { MainNav, PhoneNav } from "./main-nav"
import { MenuEntryProvider } from "./menu-entry"
import { TopBar } from "./top-bar"

/** Menu, top bar and page, the same around every section. */
export async function StaffShell({
  children,
  flush = false,
}: Readonly<{
  children: ReactNode
  /** The page draws to the edges itself. */
  flush?: boolean
}>) {
  const user = await getAuthenticatedUser()
  // Not awaited: a slow answer must not hold back the page.
  const admin = isAdmin()
  // An account without a role is sent away, maybe before the menu looks at this.
  admin.catch(() => {})
  // Only these: the rest of the settings has no place in every page.
  const billing = businessSettings().then((settings) =>
    settings ? { vatRate: settings.vatRate, stampDuty: settings.stampDuty, paymentDays: settings.paymentDays } : undefined,
  )
  const nav = {
    user,
    admin,
    roomTypes: roomTypes(),
    badges: {
      "/booking/bookings": (
        <Suspense fallback={null}>
          <PendingBookingsBadge />
        </Suspense>
      ),
      "/community/opportunities": (
        <Suspense fallback={null}>
          <NewLeadsBadge />
        </Suspense>
      ),
      Operations: (
        <Suspense fallback={null}>
          <OperationsBadge />
        </Suspense>
      ),
    },
  }

  return (
    <BillingDefaults settings={billing}>
      <MenuEntryProvider>
        <div className="flex min-h-dvh">
          <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 overflow-y-auto md:block lg:w-66">
            <MainNav {...nav} />
          </aside>
          {/* min-w-0: without it a wide child, such as the booking calendar's
              24-hour track, stretches the page instead of scrolling inside it. */}
          <div className="flex min-w-0 flex-1 flex-col pb-14 md:pb-0">
            <TopBar />
            <main className={cn("flex-1", !flush && "md:px-4")}>{children}</main>
          </div>
          <PhoneNav {...nav} />
        </div>
      </MenuEntryProvider>
    </BillingDefaults>
  )
}
