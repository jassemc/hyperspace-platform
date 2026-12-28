import type { ReactNode } from "react"
import Link from "next/link"
import { ListSearch } from "@/components/list-search"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { companyPath, type CompanyTab } from "@/app/community/companies/[id]/company-route"

/** What a list page has over its list, one size down: the title, the search and the main action. */
export function TabHeader({
  title,
  search,
  children,
}: Readonly<{
  title: string
  /** What the search says. Left out where the API only searches by customer. */
  search?: string
  children: ReactNode
}>) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 pt-2 pb-4">
      <h2 className="mr-auto text-[1.375rem] leading-tight font-extrabold tracking-tight">{title}</h2>
      {search && <ListSearch placeholder={search} className="order-last w-full sm:order-none sm:w-72" />}
      {children}
    </div>
  )
}

/** Says where the rest is: what the employer holds or pays is not in these lists. */
export function EmployerNote({
  company,
  what,
  tab,
}: Readonly<{ company: MemberDetailsDto["company"]; what: string; tab: CompanyTab }>) {
  if (!company) return null
  return (
    <p className="px-4 pb-4 text-muted-foreground">
      {what} of {company.name} are{" "}
      <Link href={companyPath(company.id, tab)} prefetch={false} className="font-bold text-primary hover:underline">
        on the company&apos;s page
      </Link>
      .
    </p>
  )
}
