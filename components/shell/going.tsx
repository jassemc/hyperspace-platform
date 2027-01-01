"use client"

import { useEffect, useState, type Dispatch, type SetStateAction } from "react"
import { useLinkStatus } from "next/link"

type OnGoing = Dispatch<SetStateAction<string | undefined>>

/** The entry to mark: the one just clicked, else the one of this page. A page of another section takes a moment. */
export function useMarked(active: string | undefined) {
  const [going, onGoing] = useState<string>()
  return { marked: going ?? active, onGoing }
}

/** Inside a link: says that it was clicked, until its page is there or another link is clicked. */
export function Going({ url, onGoing }: Readonly<{ url: string; onGoing: OnGoing }>) {
  const { pending } = useLinkStatus()
  useEffect(() => {
    if (!pending) return
    onGoing(url)
    return () => onGoing((current) => (current === url ? undefined : current))
  }, [pending, url, onGoing])
  return null
}
