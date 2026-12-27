export interface NavItem {
  title: string
  url: string
  /** Left out of the menu for everyone else. The page and the API check again. */
  adminOnly?: boolean
}

export interface NavGroup {
  title?: string
  items: NavItem[]
  /** Closed unless you are on one of its pages. */
  collapsed?: boolean
}

export const navigation: NavGroup[] = [
  {
    items: [
      { title: "Today", url: "/today" },
      { title: "Bookings", url: "/booking/bookings" },
      { title: "Check-ins", url: "/booking/checkins" },
      { title: "Opportunities", url: "/community/opportunities" },
    ],
  },
  {
    title: "People",
    items: [
      { title: "Members", url: "/community/members" },
      { title: "Companies", url: "/community/companies" },
      { title: "Memberships", url: "/community/memberships" },
    ],
  },
  {
    title: "Money",
    items: [
      { title: "Invoices", url: "/billing/invoices" },
      { title: "Charges", url: "/billing/charges" },
      { title: "Credits", url: "/billing/credits" },
      { title: "Reports", url: "/reports", adminOnly: true },
    ],
  },
  {
    title: "Set up",
    collapsed: true,
    items: [
      { title: "Rooms and desks", url: "/space/resources" },
      { title: "Room types", url: "/settings/resource-types" },
      { title: "Room prices", url: "/billing/resource-rates" },
      { title: "Plans", url: "/space/plan" },
      { title: "Plan categories", url: "/settings/plan-categories" },
      { title: "Extras", url: "/settings/extras" },
      { title: "Amenities", url: "/settings/amenities" },
      { title: "Discounts", url: "/billing/discounts" },
      { title: "Location", url: "/settings/locations" },
    ],
  },
]

/** The phone's bottom bar; its last place is More, which opens the full menu. */
export const phoneTabs: NavItem[] = [
  { title: "Today", url: "/today" },
  { title: "Bookings", url: "/booking/bookings" },
  { title: "Members", url: "/community/members" },
]

/** The entry a page belongs to: its own list, or the list it was opened from. */
export function activeUrl(pathname: string): string | undefined {
  return navigation
    .flatMap((group) => group.items)
    .find(({ url }) => pathname === url || pathname.startsWith(`${url}/`))?.url
}
