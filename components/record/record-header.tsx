import type { ReactNode } from "react"
import { PageTitle } from "@/components/page-title"

/** What the page is about: a large name, one line of facts, and what can be done. */
export function RecordHeader({
  visual,
  title,
  light,
  actions,
  children,
}: Readonly<{ visual?: ReactNode; title: string; light?: string; actions: ReactNode; children: ReactNode }>) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 pt-2 pb-6">
      <div className="flex min-w-0 flex-[1_1_24rem] flex-wrap items-center gap-x-6 gap-y-4">
        {visual}
        <div className="min-w-0 flex-[1_1_16rem] wrap-anywhere">
          <PageTitle light={light}>{title}</PageTitle>
          <div className="pt-2">{children}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">{actions}</div>
    </header>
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
