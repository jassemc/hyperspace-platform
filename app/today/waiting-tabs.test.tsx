import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { WaitingTabs, type WaitingGroup } from "./waiting-tabs"

const group = (id: string, label: string, total: number, listed = total): WaitingGroup => ({
  id, label, total, href: `/${id}`, rows: Array.from({ length: listed }, (_, i) => ({ id: `${id}${i}`, row: <li>{`${label} ${i}`}</li> })),
})
const tabs = (markup: string) =>
  [...markup.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<span[^>]*>(\d+)/g)].map(([, on, label, count]) => [label, count, on])

/** The lists on show, without the ones that only keep the height. */
const shown = (markup: string) => markup.split('<div class="col-start-1').slice(1).filter((list) => !/^[^"]*\binvisible\b/.test(list))

it("opens on the first kind, and counts what is not listed too", () => {
  const markup = renderToStaticMarkup(
    <WaitingTabs groups={[group("new", "New opportunities", 7, 5), group("late", "Overdue", 2)]} />,
  )
  expect(tabs(markup)).toEqual([["New opportunities", "7", "true"], ["Overdue", "2", "false"]])
  const [list, ...others] = shown(markup)
  expect(others).toEqual([])
  expect(list.match(/<li/g)).toHaveLength(5)
  expect(list).toMatch(/aria-label="See more \(7\): New opportunities"[^>]*href="\/new"[^>]*>See more \(7\)</)
  expect(markup).not.toContain('href="/late"')
})
