import type { ReactNode } from "react"
import { text } from "node:stream/consumers"
import { prerenderToNodeStream } from "react-dom/static"

/** Figures as they read, without the lighter type of their unit. */
export const plain = (markup: string) =>
  markup.replace(/<span class="font-light">([^<]*)<\/span>/g, "$1").replace(/<span>([^<]*)<\/span>/g, "$1")

/** For tests: a tab once every card in it has loaded, as its cards by title. */
export async function cardsOf(tab: ReactNode): Promise<Map<string, string>> {
  const { prelude } = await prerenderToNodeStream(tab)
  const sections = plain(await text(prelude)).match(/<section[^]*?<\/section>/g) ?? []
  return new Map(sections.map((markup) => [/<h2[^>]*>(.*?)<\/h2>/.exec(markup)?.[1] ?? "", markup]))
}

/** The rows of a list of shares: name, note when there is one, figure and share. */
export function shareRows(markup: string): string[][] {
  return [...markup.matchAll(/<li.*?<\/li>/g)].map(([row]) => [...row.matchAll(/>([^<>]+)</g)].map(([, text]) => text))
}

/** The cells of the table's body, row by row. */
export function cells(markup: string): string[][] {
  return [...(markup.split("<tbody")[1] ?? "").matchAll(/<tr.*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => cell.replace(/<[^>]+>/g, "")),
  )
}
