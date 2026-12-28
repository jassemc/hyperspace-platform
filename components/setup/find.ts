const plain = (words: string) =>
  words
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

/** Whether every word typed is somewhere in the text, whatever the accents and capitals. */
export function matches(text: string, typed: string): boolean {
  const found = plain(text)
  return plain(typed)
    .split(/\s+/)
    .every((word) => found.includes(word))
}

export interface SetupGroup {
  id: string
  title: string
  /** Said when the group has no rows. Without it such a group is left out. */
  empty?: string
}

export interface SetupTab<T> {
  label: string
  test: (row: T) => boolean
}

/**
 * The rows to show, and how many each button would show: a tab counts what the
 * search and the group leave, a group what the search and the tab leave.
 */
export function splitList<T>({
  rows,
  typed,
  searchText,
  tabs = [],
  tabLabel,
  groups = [],
  groupOf = () => "",
  picked = null,
}: Readonly<{
  rows: T[]
  typed: string
  searchText: (row: T) => string
  tabs?: SetupTab<T>[]
  tabLabel?: string
  groups?: SetupGroup[]
  groupOf?: (row: T) => string
  /** The id of the group chosen, null for all of them. */
  picked?: string | null
}>) {
  const used = groups.filter(({ id, empty }) => empty || rows.some((row) => groupOf(row) === id))
  // Moving the last row out of a group takes its button away.
  const pick = used.find(({ id }) => id === picked)
  const place = new Map(used.map(({ id }, index) => [id, index]))
  const tab = tabs.find(({ label }) => label === tabLabel) ?? tabs[0]

  const typedFor = rows.filter((row) => matches(searchText(row), typed))
  const inTab = tab ? typedFor.filter(tab.test) : typedFor
  const inPick = (row: T) => !pick || groupOf(row) === pick.id
  return {
    shown: inTab
      .filter(inPick)
      .toSorted((a, b) => (place.get(groupOf(a)) ?? 0) - (place.get(groupOf(b)) ?? 0)),
    /** How many there are in the tab, whatever their group. */
    found: inTab.length,
    tab,
    tabs: tabs.map((one) => ({ ...one, count: typedFor.filter((row) => one.test(row) && inPick(row)).length })),
    pick,
    picks: used.map((group) => ({ ...group, count: inTab.filter((row) => groupOf(row) === group.id).length })),
  }
}
