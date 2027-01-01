export interface NavItem {
  title: string
  url: string
  /** Left out of the menu for everyone else. The page and the API check again. */
  adminOnly?: boolean
  /** The lists that share this entry, its own among them. */
  pages?: { title: string; url: string }[]
}

export interface NavGroup {
  title?: string
  /** Open until someone closes it. The others open on their own pages. */
  startsOpen?: boolean
  items: NavItem[]
}

export const ROOMS_URL = "/space/resources"

/** The rooms of one type. */
export const roomTypeUrl = (slug: string) => `${ROOMS_URL}?type=${slug}`

/** One room, open in its list. Without its type it opens in the list of all rooms. */
export const roomUrl = (id: string, typeSlug?: string) =>
  typeSlug ? `${roomTypeUrl(typeSlug)}&room=${id}` : `${ROOMS_URL}?room=${id}`

export const CATALOG = [
  { title: "Room types", url: "/settings/resource-types" },
  { title: "Amenities", url: "/settings/amenities" },
  { title: "Plan categories", url: "/settings/plan-categories" },
  { title: "Expense categories", url: "/settings/expense-categories" },
]

/** Staff call a ticket a receipt; the API and the addresses keep "ticket". */
export const DOCUMENTS = [
  { title: "Invoices", url: "/billing/invoices" },
  { title: "Receipts", url: "/billing/tickets" },
]

export const navigation: NavGroup[] = [
  {
    items: [
      { title: "Today", url: "/today" },
      { title: "Reports", url: "/reports", adminOnly: true },
    ],
  },
  {
    title: "Operations",
    startsOpen: true,
    items: [
      { title: "Bookings", url: "/booking/bookings" },
      { title: "Check-ins", url: "/booking/checkins" },
      { title: "Opportunities", url: "/community/opportunities" },
      { title: "People", url: "/community/members" },
      { title: "Companies", url: "/community/companies" },
      { title: "Memberships", url: "/community/memberships" },
      { title: "Day passes", url: "/community/passes" },
    ],
  },
  {
    title: "Billing",
    items: [
      { title: "Invoices & receipts", url: DOCUMENTS[0].url, pages: DOCUMENTS },
      { title: "Payments", url: "/billing/payments" },
      { title: "Charges", url: "/billing/charges" },
      { title: "Expenses", url: "/billing/expenses" },
      { title: "Retenue à la source", url: "/billing/withholdings", adminOnly: true },
      { title: "Plans", url: "/space/plan" },
      { title: "Room prices", url: "/billing/resource-rates" },
      { title: "Extras", url: "/settings/extras" },
      { title: "Discounts & vouchers", url: "/billing/discounts" },
    ],
  },
  {
    title: "Space",
    items: [
      // The menu shows an entry for each room type in its place.
      { title: "Rooms and desks", url: ROOMS_URL },
    ],
  },
  {
    title: "Settings",
    items: [
      { title: "Business", url: "/settings/business" },
      { title: "Location & hours", url: "/settings/locations" },
      { title: "Billing", url: "/settings/billing" },
      { title: "Catalog", url: CATALOG[0].url, pages: CATALOG },
    ],
  },
]

/** The phone's bottom bar; its last place is More, which opens the full menu. */
export const phoneTabs: NavItem[] = [
  { title: "Today", url: "/today" },
  { title: "Bookings", url: "/booking/bookings" },
  { title: "People", url: "/community/members" },
]

/** The entry a page belongs to: its own list, or the list it was opened from. */
export function activeUrl(pathname: string, roomType?: string | null): string | undefined {
  if (pathname === ROOMS_URL && roomType) return roomTypeUrl(roomType)
  return navigation
    .flatMap((group) => group.items)
    .find(({ url, pages = [{ url }] }) => pages.some((page) => pathname === page.url || pathname.startsWith(`${page.url}/`)))?.url
}

/** Whether this page is one of the section's. */
export const isWithin = ({ items }: NavGroup, active: string | undefined) =>
  items.some(({ url }) => active === url || active?.startsWith(`${url}?`))

/** `chosen` is what was opened or closed by hand, by title. */
export function isOpen(group: NavGroup, active: string | undefined, chosen: Record<string, boolean>): boolean {
  if (!group.title) return true
  return chosen[group.title] ?? (Boolean(group.startsOpen) || isWithin(group, active))
}
