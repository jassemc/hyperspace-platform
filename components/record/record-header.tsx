import type { ReactNode } from "react"
import { type LucideIcon, Mail, Phone } from "lucide-react"
import { PageTitle } from "@/components/page-title"
import { Badge } from "@/components/ui/badge"
import { StatusTag, type StatusTone } from "@/components/status-tag"

export const headerLink = "text-primary underline-offset-3 hover:underline"

/** Who or what a page is about, how it stands, and what can be done, whichever tab is open. */
export function RecordHeader({
  visual,
  title,
  light,
  tags,
  badges,
  actions,
  children,
}: Readonly<{
  /** A hexagon, sized by `headerHexagon`. */
  visual: ReactNode
  title: string
  light?: string
  /** How it stands, right after the name. */
  tags: ReactNode
  badges?: ReactNode
  /** One menu. */
  actions: ReactNode
  /** The `HeaderFact`s. */
  children: ReactNode
}>) {
  return (
    <header className="px-4 pt-2 pb-5">
      <div className="flex items-start gap-3 md:gap-5">
        {visual}
        <div className="min-w-0 flex-1 self-center wrap-anywhere">
          {/* Inline, so that the status follows the last word of the name, also when the name wraps. */}
          <div className="max-md:[&_h1]:text-[1.625rem] [&_h1]:inline">
            <PageTitle light={light}>{title}</PageTitle>{" "}
            <span className="ml-1 inline-flex flex-wrap items-center gap-1.5 align-middle md:ml-2">{tags}</span>
          </div>
          {badges && <div className="flex flex-wrap gap-1.5 pt-2.5">{badges}</div>}
        </div>
        {actions}
      </div>
      {/* Under the name on a wide screen: as far in as the hexagon and its gap. */}
      <ul className="flex flex-col gap-x-6 gap-y-2 pt-4 md:flex-row md:flex-wrap md:pt-3 md:pl-22.5">{children}</ul>
    </header>
  )
}

export const headerHexagon = "h-14 w-12 text-lg md:h-20 md:w-17.5 md:text-2xl"

export function HeaderTag({ tone, children }: Readonly<{ tone: StatusTone; children: ReactNode }>) {
  return (
    <StatusTag tone={tone} className="px-2 text-xs">
      {children}
    </StatusTag>
  )
}

/** The tags staff gave it. */
export function HeaderBadges({ tags }: Readonly<{ tags: string[] }>) {
  return tags.map((tag) => (
    <Badge key={tag} variant="secondary" className="border-0">
      {tag}
    </Badge>
  ))
}

/** One fact beside its icon. The label is for screen readers and for the pointer. */
export function HeaderFact({
  icon: Icon,
  label,
  children,
}: Readonly<{ icon: LucideIcon; label: string; children: ReactNode }>) {
  return (
    <li title={label} className="flex min-w-0 items-start gap-2">
      <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 wrap-anywhere">
        <span className="sr-only">{label}: </span>
        {children}
      </span>
    </li>
  )
}

/** How to reach them. What is missing is left out. */
export function ContactFacts({ email, phone }: Readonly<{ email?: string | null; phone?: string | null }>) {
  return (
    <>
      {email && (
        <HeaderFact icon={Mail} label="Email">
          <a href={`mailto:${email}`} className={headerLink}>
            {email}
          </a>
        </HeaderFact>
      )}
      {phone && (
        <HeaderFact icon={Phone} label="Phone">
          <a href={`tel:${phone.replace(/\s+/g, "")}`} className={headerLink}>
            {phone}
          </a>
        </HeaderFact>
      )}
    </>
  )
}

/** For a record the API could not give us. A missing one gets the not-found page. */
export function RecordFailed({ what }: Readonly<{ what: string }>) {
  return (
    <p className="px-4 py-8 text-lg font-semibold text-destructive">
      Could not load this {what}. Reload to try again.
    </p>
  )
}
