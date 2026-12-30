import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DetailTabs } from "@/components/detail-tabs"
import { FIGURES_FAILED } from "./figures-text"
import { PeriodPicker } from "./period-picker"
import { CardSkeleton, FigureRow, NowCard, ReportCard } from "./report-card"
import { ReportNavigation } from "./report-navigation"
import { ReportTabs } from "./report-tabs"

/** Tests run without a browser: the controls hand over what a click would call. */
const page = vi.hoisted(() => ({
  search: "",
  push: vi.fn(),
  clicks: new Map<string, () => void>(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: page.push }),
  useSearchParams: () => new URLSearchParams(page.search),
}))
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useTransition: () => [false, (run: () => void) => run()],
  useOptimistic: (value: unknown) => [value, () => {}],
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
  return renderToStaticMarkup(content)
}
const click = (name: string) => {
  const run = page.clicks.get(name)
  if (!run) throw new Error(`Nothing called "${name}" to click`)
  run()
}

beforeEach(() => {
  page.push.mockClear()
  page.clicks.clear()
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

  it("offers the months of a link older than the usual list, and nothing between", () => {
    const markup = show("", "2015-03", "2015-08")
    expect(markup).toContain('<option value="2015-03" selected="">March 2015</option>')
    expect(markup).toContain('<option value="2015-08" selected="">August 2015</option>')
    expect(markup).not.toContain('value="2016-01"')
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

describe("figures", () => {
  const figures = [
    { label: "Late invoices", value: "90 TND", note: "1 invoice", href: "/reports?tab=money" },
    { label: "Quiet members", value: "4" },
  ]

  it("says that Now does not follow the period", () => {
    const markup = renderToStaticMarkup(<NowCard figures={figures} />)
    expect(markup).toMatch(/<h2[^>]*>Now<\/h2>/)
    expect(markup).toContain("As of today, whatever the period.")
    expect(markup).toContain("90 TND")
  })

  it("puts each group of Now under its own heading", () => {
    const [late, quiet] = figures
    const markup = renderToStaticMarkup(
      <NowCard groups={[{ title: "Money", figures: [late] }, { title: "People", figures: [quiet] }]} />,
    )
    expect(markup).toContain("As of today, whatever the period.")
    expect(markup).toMatch(/<h3[^>]*>Money<\/h3><dl.*Late invoices.*<\/dl>.*<h3[^>]*>People<\/h3><dl.*Quiet members.*<\/dl>/)
    expect(markup.match(/<dl/g)).toHaveLength(2)
    expect(renderToStaticMarkup(<NowCard figures={figures} />)).not.toContain("<h3")
  })

  it("links a figure only when it leads somewhere", () => {
    const markup = renderToStaticMarkup(<FigureRow figures={figures} />)
    expect(markup.match(/<a /g)).toHaveLength(1)
    expect(markup).toMatch(/<a[^>]*href="\/reports\?tab=money"[^>]*>Late invoices<\/a>/)
    expect(markup).toContain("1 invoice")
  })
})
