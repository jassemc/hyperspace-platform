export interface SettingsPage {
  label: string
  url: string
}

export interface SettingsTab extends SettingsPage {
  /** The lists behind a tab that has more than one; its own address is the first of them. */
  pages?: SettingsPage[]
}

export const SETTINGS_TABS: SettingsTab[] = [
  { label: "Business", url: "/settings/business" },
  { label: "Location & hours", url: "/settings/locations" },
  { label: "Billing", url: "/settings/billing" },
  {
    label: "Catalog",
    url: "/settings/resource-types",
    pages: [
      { label: "Room types", url: "/settings/resource-types" },
      { label: "Amenities", url: "/settings/amenities" },
      { label: "Plan categories", url: "/settings/plan-categories" },
    ],
  },
]

/** The open tab. None for a page that only shares the address, like Extras. */
export const tabOf = (pathname: string): SettingsTab | undefined =>
  SETTINGS_TABS.find(({ url, pages }) => url === pathname || pages?.some((page) => page.url === pathname))
