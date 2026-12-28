"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Loader2, Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** The search box of a list, with its cross to empty it. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  loading = false,
  className,
}: Readonly<{
  value: string
  onChange: (value: string) => void
  placeholder: string
  loading?: boolean
  className?: string
}>) {
  const Icon = loading ? Loader2 : Search
  return (
    <div className={cn("relative", className)}>
      <Icon
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground",
          loading && "animate-spin",
        )}
      />
      <Input
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 pl-9 pr-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <X className="h-3.5 w-3.5" />
          <span className="sr-only">Clear search</span>
        </button>
      )}
    </div>
  )
}

/** The search box on its own, for a page that has it beside the title. The list reads the term from the address. */
export function ListSearch({
  placeholder,
  tab,
  recordParam,
  className,
}: Readonly<{
  placeholder: string
  /** The tab on screen when the page chose it, so that a search stays on it. */
  tab?: string
  /** The query param of the record open beside the list, which a search closes. */
  recordParam?: string
  className?: string
}>) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [loading, startTransition] = useTransition()
  const inAddress = searchParams.get("name") ?? ""
  const [value, setValue] = useState(inAddress)

  // A term that this box did not write came from Back, the menu or "Clear filters".
  const written = useRef(inAddress)
  useEffect(() => {
    if (inAddress === written.current) return
    written.current = inAddress
    setValue(inAddress)
  }, [inAddress])

  // One request per pause in typing, not per keystroke.
  useEffect(() => {
    if (value === inAddress) return
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set("name", value)
      else params.delete("name")
      if (tab && !params.has("status")) params.set("status", tab)
      params.delete("page") // a narrower list starts at the first page
      if (recordParam) params.delete(recordParam)
      written.current = value
      const query = params.toString()
      startTransition(() => router.replace(query ? `?${query}` : pathname))
    }, 300)
    return () => clearTimeout(timer)
  }, [value, inAddress, searchParams, router, pathname, tab, recordParam])

  return <SearchBox value={value} onChange={setValue} placeholder={placeholder} loading={loading} className={className} />
}
