import type { ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

/** A titled part of a details page. `aside` sits at the far end of the title. */
export function RecordSection({
  id,
  title,
  aside,
  className,
  children,
}: Readonly<{ id?: string; title: string; aside?: ReactNode; className?: string; children: ReactNode }>) {
  return (
    <section id={id} data-slot="record-section" className={className}>
      <div data-slot="record-title" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-[1.375rem] leading-tight font-extrabold tracking-tight">{title}</h2>
        {aside}
      </div>
      <div className="pt-2">{children}</div>
    </section>
  )
}

/** Draws the parts inside it as cards, framed like the tables. */
export function RecordCards({ className, children }: Readonly<{ className?: string; children: ReactNode }>) {
  return (
    <div
      className={cn(
        "space-y-4 *:data-[slot=record-section]:rounded-xl *:data-[slot=record-section]:border *:data-[slot=record-section]:px-4 *:data-[slot=record-section]:pt-2.5 *:data-[slot=record-section]:pb-1.5 md:*:data-[slot=record-section]:px-5 **:data-[slot=record-title]:min-h-11 [&_li:last-child]:border-b-0 [&_dl>div:last-child]:border-b-0",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function SeeAll({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">
      {children}
    </Link>
  )
}

export function RecordRows({ children }: Readonly<{ children: ReactNode }>) {
  return <ul>{children}</ul>
}

/** One line of a list: an optional date in front, a bold name, a quieter line, a figure at the end. */
export function RecordRow({
  date,
  title,
  detail,
  aside,
}: Readonly<{ date?: string; title: ReactNode; detail?: ReactNode; aside?: ReactNode }>) {
  return (
    <li className="flex items-start gap-x-4 border-b py-3">
      {date && <span className="w-18 shrink-0 text-muted-foreground">{date}</span>}
      <div className="min-w-0 flex-1 wrap-anywhere">
        <div className="font-bold">{title}</div>
        {detail && <div className="text-muted-foreground">{detail}</div>}
      </div>
      {aside && <div className="shrink-0 text-right tabular-nums">{aside}</div>}
    </li>
  )
}

/** Label and value pairs. A fact without a value is left out by the caller. */
export function Facts({ children }: Readonly<{ children: ReactNode }>) {
  return <dl>{children}</dl>
}

export function Fact({
  label,
  strong = false,
  children,
}: Readonly<{ label: ReactNode; strong?: boolean; children: ReactNode }>) {
  return (
    <div className="flex items-start justify-between gap-x-6 border-b py-2.5">
      <dt className={strong ? "font-extrabold" : "text-muted-foreground"}>{label}</dt>
      <dd className={strong ? "text-right font-extrabold tabular-nums" : "min-w-0 text-right tabular-nums wrap-anywhere"}>
        {children}
      </dd>
    </div>
  )
}

export function Nothing({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="py-2 text-muted-foreground">{children}</p>
}
