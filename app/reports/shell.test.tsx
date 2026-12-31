import type { ComponentProps, ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { BigFigure } from "@/components/stat-card"
import { DetailTabs } from "@/components/detail-tabs"
import { FIGURES_FAILED } from "./figures-text"
import { PeriodPicker } from "./period-picker"
import { CardSkeleton, FigureRow, NowCard, ReportCard, StatCards } from "./report-card"
import { ReportNavigation } from "./report-navigation"
import { ReportTabs } from "./report-tabs"
import { plain } from "./tab-markup"

/** Tests run without a browser: the controls hand over what a click would call. */
const page = vi.hoisted(() => ({
  search: "",
  push: vi.fn(),
  /** The browser was kept from following a link by itself. */
  stayed: vi.fn(),
  clicks: new Map<string, () => void>(),
  /** What a change of each select would call, by the end of its id. */
  choices: new Map<string, (value: string) => void>(),
  states: [] as unknown[],
  read: 0,
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: page.push }),
  useSearchParams: () => new URLSearchParams(page.search),
}))
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useTransition: () => [false, (run: () => void) => run()],
  useOptimistic: (value: unknown) => [value, () => {}],
  // Kept from one rendering to the next, in the order they are read.
  useState: (initial: unknown) => {
    const place = page.read++
    if (!(place in page.states)) page.states[place] = initial
    return [page.states[place], (value: unknown) => { page.states[place] = value }]
  },
}))
vi.mock("next/link", () => ({
  default: ({ children, href, onNavigate }: { children: string; href: string; onNavigate?: (event: { preventDefault: () => void }) => void }) => {
    page.clicks.set(children, () => onNavigate?.({ preventDefault: page.stayed }))
    return <a href={href}>{children}</a>
  },
}))
vi.mock("@/components/ui/native-select", () => ({
  NativeSelect: ({ onChange, ...props }: ComponentProps<"select">) => {
    const change = onChange as unknown as (event: { target: { value: string } }) => void
    page.choices.set(String(props.id).split("-").at(-1) ?? "", (value) => change({ target: { value } }))
    return <select {...props} onChange={() => {}} />
  },
}))
vi.mock("@/components/ui/tabs", () => {
  let select: (value: string) => void = () => {}
  return {
    Tabs: ({ children, onValueChange }: { children: ReactNode; onValueChange: (value: string) => void }) => {
      select = onValueChange
      return children
    },
    TabsList: ({ children }: { children: ReactNode }) => children,
    TabsTrigger: ({ children, value }: { children: [string, ...ReactNode[]]; value: string }) => {
      const choose = select
      page.clicks.set(children[0], () => choose(value))
      return children
    },
  }
})
vi.mock("@/components/ui/popover", () => {
  const Open = ({ children }: { children: ReactNode }) => children
  return { Popover: Open, PopoverTrigger: Open, PopoverContent: Open }
})
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, "aria-pressed": pressed }: { children: ReactNode; onClick?: () => void; "aria-pressed"?: boolean }) => {
    if (typeof children === "string" && onClick) page.clicks.set(children, onClick)
    return <button aria-pressed={pressed}>{children}</button>
  },
}))

const open = (search: string, content: ReactNode) => {
  page.search = search
  page.read = 0
  return renderToStaticMarkup(content)
}
const click = (name: string) => {
  const run = page.clicks.get(name)
  if (!run) throw new Error(`Nothing called "${name}" to click`)
  run()
}

beforeEach(() => {
  page.push.mockClear()
  page.stayed.mockClear()
  page.clicks.clear()
  page.choices.clear()
  page.states = []
})

describe("ReportTabs", () => {
  const show = (search: string) =>
    open(search, <ReportNavigation><ReportTabs activeTab="money">the figures</ReportTabs></ReportNavigation>)

  it("keeps the period when another tab opens", () => {
    expect(show("tab=money&from=2026-01&to=2026-06")).toContain("the figures")
    click("People")
    expect(page.push).toHaveBeenCalledExactlyOnceWith("?tab=people&from=2026-01&to=2026-06")
  })

  it("does nothing for the tab already open", () => {
    show("tab=money")
    click("Money")
    expect(page.push).not.toHaveBeenCalled()
  })
})

describe("PeriodPicker", () => {
  const show = (search: string, fromMonth = "2026-01", toMonth = "2026-12") =>
    open(
      search,
      <ReportNavigation>
        <PeriodPicker fromMonth={fromMonth} toMonth={toMonth} current="2026-12" active="this-year" />
      </ReportNavigation>,
    )

  it("keeps the tab when another period is chosen", () => {
    show("tab=space&from=2026-01&to=2026-12")
    click("Last year")
    expect(page.push).toHaveBeenCalledExactlyOnceWith("?tab=space&from=2025-01&to=2025-12")
  })

  it("marks the quick choice in use and says the period in words", () => {
    const markup = show("tab=space")
    expect(markup).toContain("January to December 2026, December so far")
    expect(markup.match(/aria-pressed="true">([^<]*)/)?.[1]).toBe("This year")
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1)
  })

  it("opens this month and last month", () => {
    show("tab=money")
    click("Last month")
    expect(page.push).toHaveBeenLastCalledWith("?tab=money&from=2026-11&to=2026-11")
    click("This month")
    expect(page.push).toHaveBeenLastCalledWith("?tab=money&from=2026-12&to=2026-12")
  })

  it("does not load again for the period already shown", () => {
    show("")
    click("This year")
    expect(page.push).not.toHaveBeenCalled()
  })

  it("offers no month after the running one", () => {
    const offered = [...show("").matchAll(/<option value="([^"]*)"/g)].map(([, month]) => month)
    expect(offered).toContain("2026-12")
    expect(offered.filter((month) => month > "2026-12")).toEqual([])
  })

  it("shows the months chosen by hand, and keeps the tab", () => {
    const search = "tab=space&from=2026-01&to=2026-12"
    show(search)
    page.choices.get("from")?.("2025-11")
    show(search)
    page.choices.get("to")?.("2026-02")
    show(search)
    expect(page.push).not.toHaveBeenCalled()
    click("Show these months")
    expect(page.push).toHaveBeenCalledExactlyOnceWith("?tab=space&from=2025-11&to=2026-02")
  })

  it("offers every year back to the first month of an old link", () => {
    const markup = show("", "2015-03", "2015-08")
    expect(markup).toContain('<option value="2015-03" selected="">March 2015</option>')
    expect(markup).toContain('<option value="2015-08" selected="">August 2015</option>')
    const years = [...markup.matchAll(/<optgroup label="(\d+)"/g)].map(([, year]) => Number(year))
    const everyYear = Array.from({ length: 12 }, (_, index) => 2026 - index)
    expect(years).toEqual([...everyYear, ...everyYear])
  })

  it("offers five years for a recent period", () => {
    expect(show("").match(/<optgroup/g)).toHaveLength(2 * 5)
  })
})

it("DetailTabs still drops the dates of a list when the tab changes", () => {
  open(
    "tab=invoices&from=2026-01-01&to=2026-06-30&page=2&back=x",
    <DetailTabs
      tabs={[{ value: "invoices", label: "Invoices" }, { value: "bookings", label: "Bookings" }]}
      activeTab="invoices"
    >
      list
    </DetailTabs>,
  )
  click("Bookings")
  expect(page.push).toHaveBeenCalledExactlyOnceWith("?tab=bookings&back=x")
})

describe("ReportCard", () => {
  const table = { headers: ["Month", "Received"], rows: [["January 2026", "20 TND"]], emptyMessage: "Nothing received." }
  const card = (props: Partial<Parameters<typeof ReportCard>[0]>) =>
    renderToStaticMarkup(<ReportCard title="Received" {...props} />)

  it("folds the table under a chart", () => {
    const markup = card({ table, chart: <i>bars</i> })
    expect(markup).toMatch(/<i>bars<\/i>.*<details.*<summary[^>]*>Show the table<\/summary>.*<table.*<\/table>.*<\/details>/)
  })

  it("leaves the table open without a chart", () => {
    const markup = card({ table })
    expect(markup).toContain("20 TND")
    expect(markup).not.toContain("<details")
  })

  it.each([null, undefined])("says in place of chart and table that the rows could not be loaded (%s)", (rows) => {
    const markup = card({ table: { ...table, rows }, chart: <i>bars</i> })
    expect(markup).toContain(FIGURES_FAILED)
    expect(markup).not.toMatch(/bars|<table|<details|Nothing received/)
  })

  it("says in the open that there is nothing", () => {
    const markup = card({ table: { ...table, rows: [] }, chart: <i>bars</i> })
    expect(markup).toContain("Nothing received.")
    expect(markup).not.toMatch(/bars|<table|<details/)
    expect(markup).not.toContain(FIGURES_FAILED)
  })

  it("shows its figure, its lines, its link and free content", () => {
    const markup = card({
      subtitle: "By month.",
      figure: "120 TND",
      figureNote: "received in 2026",
      link: { href: "/billing/payments", label: "Payments" },
      children: <b>grid</b>,
    })
    for (const text of ["By month.", "120 TND", "received in 2026", "<b>grid</b>"]) expect(markup).toContain(text)
    expect(markup).toMatch(/<a[^>]*href="\/billing\/payments"[^>]*>Payments<\/a>/)
  })

  it.each([undefined, "bookings in 2026"])("shows a figure of zero (note: %s)", (figureNote) => {
    expect(card({ figure: 0, figureNote })).toMatch(/<p class="[^"]*font-extrabold[^"]*">0<\/p>/)
  })

  it("shows no figure when there is none", () => {
    expect(card({ figure: null, figureNote: "bookings in 2026" })).not.toMatch(/<p class="[^"]*font-extrabold/)
  })

  it("spans both columns only when wide, and so does its skeleton", () => {
    expect(card({ wide: true })).toContain("xl:col-span-2")
    expect(card({})).not.toContain("xl:col-span-2")
    expect(renderToStaticMarkup(<CardSkeleton wide />)).toContain("xl:col-span-2")
    expect(renderToStaticMarkup(<CardSkeleton />)).not.toContain("xl:col-span-2")
  })
})

describe("a figure that opens a tab", () => {
  const show = (figure: object) =>
    open(
      "tab=overview&from=2026-01&to=2026-06",
      <ReportNavigation><FigureRow figures={[{ label: "Quiet members", value: "4", ...figure }]} /></ReportNavigation>,
    )

  it("goes through the strip on a click, and is still a link", () => {
    const href = "/reports?tab=people"
    expect(show({ tab: "people", href })).toContain(`<a href="${href}">Quiet members</a>`)
    click("Quiet members")
    expect(page.stayed).toHaveBeenCalledOnce()
    expect(page.push).toHaveBeenCalledExactlyOnceWith("?tab=people&from=2026-01&to=2026-06")
  })

  it("leaves a link to another page to the browser", () => {
    show({ href: "/billing/invoices" })
    click("Quiet members")
    expect(page.stayed).not.toHaveBeenCalled()
    expect(page.push).not.toHaveBeenCalled()
  })
})

describe("figures", () => {
  const figures = [
    { label: "Late invoices", value: "90 TND", note: "1 invoice", href: "/reports?tab=money" },
    { label: "Quiet members", value: "4" },
  ]

  it("names the card of today Now", () => {
    const markup = plain(renderToStaticMarkup(<NowCard figures={figures} />))
    expect(markup).toMatch(/<h2[^>]*>Now<\/h2>/)
    expect(markup).toContain("90 TND")
  })

  it("puts each group of Now under its own heading", () => {
    const [late, quiet] = figures
    const markup = renderToStaticMarkup(
      <NowCard groups={[{ title: "Money", figures: [late] }, { title: "People", figures: [quiet] }]} />,
    )
    expect(markup).toMatch(/<h3[^>]*>Money<\/h3><div[^>]*><dl.*Late invoices.*<\/dl>.*<h3[^>]*>People<\/h3><div[^>]*><dl.*Quiet members.*<\/dl>/)
    expect(markup.match(/<dl/g)).toHaveLength(2)
    expect(renderToStaticMarkup(<NowCard figures={figures} />)).not.toContain("<h3")
  })

  it.each([
    [1, []],
    [2, ["@2xs:grid-cols-2"]],
    [3, ["@2xs:grid-cols-2", "@3xl:grid-cols-3"]],
    [4, ["@2xs:grid-cols-2", "@4xl:grid-cols-4"]],
    [5, ["@2xs:grid-cols-2", "@3xl:grid-cols-6"]],
    [6, ["@2xs:grid-cols-2", "@3xl:grid-cols-3", "@8xl:grid-cols-6"]],
    [8, ["@2xs:grid-cols-2", "@3xl:grid-cols-3", "@8xl:grid-cols-6"]],
  ])("never has more columns than its %i figures", (count, columns) => {
    const row = Array.from({ length: count }, (_, index) => ({ label: `Figure ${index}`, value: "1" }))
    expect(renderToStaticMarkup(<FigureRow figures={row} />).match(/@\w+:grid-cols-\d/g) ?? []).toEqual(columns)
  })

  it("writes the unit of a figure in light type, and keeps a name whole", () => {
    const write = (value: string) => renderToStaticMarkup(<BigFigure>{value}</BigFigure>)
    expect(write("1,660 TND HT")).toBe('1,660<span class="font-light"> TND HT</span>')
    expect(write("-20 TND")).toBe('-20<span class="font-light"> TND</span>')
    for (const whole of ["+5", "40%", "–", "Alpha Room"]) expect(write(whole)).toBe(whole)
  })

  it("puts an arrow only on the cards that open something", () => {
    expect(renderToStaticMarkup(<StatCards figures={figures} />).match(/lucide-arrow-up-right/g)).toHaveLength(1)
  })

  it("links a figure only when it leads somewhere", () => {
    const markup = renderToStaticMarkup(<FigureRow figures={figures} />)
    expect(markup.match(/<a /g)).toHaveLength(1)
    expect(markup).toMatch(/<a[^>]*href="\/reports\?tab=money"[^>]*>Late invoices<\/a>/)
    expect(markup).toContain("1 invoice")
  })
})
