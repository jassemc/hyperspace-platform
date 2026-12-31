"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

const Entry = createContext<{ url?: string; choose: (url?: string) => void }>({ choose: () => {} })

/** Around the menu and the page, so that a page can say which entry it belongs to. */
export function MenuEntryProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [url, choose] = useState<string>()
  return <Entry value={{ url, choose }}>{children}</Entry>
}

/** The entry the page asked for, if any. */
export const useMenuEntry = () => useContext(Entry).url

/** On a page whose address belongs to another entry: tickets and invoices share theirs. */
export function MenuEntry({ url }: Readonly<{ url: string }>) {
  const { choose } = useContext(Entry)
  useEffect(() => {
    choose(url)
    return () => choose(undefined)
  }, [choose, url])
  return null
}
