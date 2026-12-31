import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { WaitingTabs, type WaitingGroup } from "./waiting-tabs"

const group = (id: string, label: string, total: number, listed = total): WaitingGroup => ({
  id, label, total, href: `/${id}`, rows: Array.from({ length: listed }, (_, i) => ({ id: `${id}${i}`, row: <li>{`${label} ${i}`}</li> })),
})
const tabs = (markup: string) =>
  [...markup.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<span[^>]*>(\d+)/g)].map(([, on, label, count]) => [label, count, on])

it("starts with everything, and counts what is not listed too", () => {
  const markup = renderToStaticMarkup(<WaitingTabs groups={[group("new", "New opportunities", 7, 5), group("late", "Overdue", 2)]} />)
  expect(tabs(markup)).toEqual([["All", "9", "true"], ["New opportunities", "7", "false"], ["Overdue", "2", "false"]])
  expect(markup.match(/<li/g)).toHaveLength(7)
  expect(markup).toMatch(/href="\/new"[^>]*>New opportunities: see all 7</)
  expect(markup).not.toContain('href="/late"')
})

it("needs no tabs for a single kind, and still names it", () => {
  const markup = renderToStaticMarkup(<WaitingTabs groups={[group("late", "Overdue", 2)]} />)
  expect(markup).not.toContain("<button")
  expect(markup).toContain(">Overdue</p>")
})
