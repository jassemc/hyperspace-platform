"use client"

import { useState } from "react"
import { SLUG_LENGTH, toSlug, typedSlug } from "@/lib/slug"
import { TextField } from "./fields"

interface SlugFieldProps {
  /** The one it has. It is fixed, so it is only shown, and not posted. */
  slug?: string
  /** What the name field has now. */
  name: string
  placeholder?: string
  hint?: string
}

/** What the websites know it by. A new one follows the name until it is typed. Posts `slug`. */
export function SlugField({ slug, ...field }: Readonly<SlugFieldProps>) {
  if (!slug) return <NewSlugField {...field} />
  return <TextField name="slug" label="Slug" value={slug} disabled hint="The website finds its texts by it, so it stays the same." />
}

function NewSlugField({ name, placeholder = "meeting_room", hint = "The website finds its texts by it." }: Readonly<Omit<SlugFieldProps, "slug">>) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <TextField
      name="slug"
      label="Slug"
      value={typed ?? toSlug(name)}
      onChange={(event) => setTyped(typedSlug(event.target.value))}
      // Emptied, it goes back to the name.
      onBlur={() => setTyped((typed && toSlug(typed)) || null)}
      placeholder={placeholder}
      hint={`${hint} Small letters, digits and _. It cannot be changed later.`}
      maxLength={SLUG_LENGTH}
      autoCapitalize="none"
      autoComplete="off"
      spellCheck={false}
    />
  )
}
