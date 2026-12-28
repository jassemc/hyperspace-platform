import Link from "next/link"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { companyPath, type CompanyTab } from "@/app/community/companies/[id]/company-route"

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
