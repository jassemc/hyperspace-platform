"use client"

import { useState } from "react"
import { SLUG_LENGTH, toSlug, typedSlug } from "@/lib/slug"
import { TextField } from "./fields"

/** The short name in links and on the website. A new one follows the name until it is typed. Posts `slug`. */
export function SlugField({ slug, name }: Readonly<{ slug?: string; /** What the name field has now. */ name: string }>) {
  const [typed, setTyped] = useState(slug ?? null)
  return (
    <TextField
      name="slug"
      label="Slug"
      value={typed ?? toSlug(name)}
      onChange={(event) => setTyped(typedSlug(event.target.value))}
      // Emptied, it goes back to the one it had, or to the name.
      onBlur={() => setTyped((typed && toSlug(typed)) || (slug ?? null))}
      placeholder="meeting_room"
      hint={slug ? "Links and the website use it. Changing it can break them." : "Used in links and on the website: small letters, digits and _."}
      maxLength={SLUG_LENGTH}
      autoCapitalize="none"
      autoComplete="off"
      spellCheck={false}
    />
  )
}
