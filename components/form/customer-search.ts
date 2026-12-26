"use server"

import { runSearch, type SearchSource } from "@/components/shell/search"
import { getListCompanies, getListMembers } from "@/lib/service"
import type { CompanyDto, MemberDto } from "@/lib/service/HsService"
import { pageResult } from "@/lib/search-params"
import type { Customer } from "./customer-picker"

export interface CustomerSearch {
  customers: Customer[]
  /** The lists that could not be read, so a gap is not taken for "nobody". */
  failed: string[]
}

const PAGE = { limit: 8, offset: 0, sort: "ASC" as const }

/** Members and companies in one search: the desk knows a name, not which list it is in. */
export async function customerSearchAction(q: string, only?: Customer["kind"]): Promise<CustomerSearch> {
  const all: SearchSource[] = [
    {
      label: "Members",
      load: async (term) => ({
        hits: pageResult<MemberDto>(await getListMembers({ ...PAGE, q: term })).results.map((member) => ({
          id: member.id,
          title: member.fullName,
          detail: member.company?.name || member.email || member.phone || "",
          href: "",
        })),
      }),
    },
    {
      label: "Companies",
      load: async (term) => ({
        hits: pageResult<CompanyDto>(await getListCompanies({ ...PAGE, q: term })).results.map((company) => ({
          id: company.id,
          title: company.name,
          detail: company.email || company.phone || "",
          href: "",
        })),
      }),
    },
  ]
  const sources = only ? all.filter(({ label }) => label === (only === "member" ? "Members" : "Companies")) : all
  const groups = await runSearch(q, sources)
  return {
    customers: groups.flatMap(({ label, hits }) =>
      (hits ?? []).map(({ id, title, detail }) => ({
        id,
        kind: label === "Members" ? ("member" as const) : ("company" as const),
        title,
        detail: [label === "Members" ? "Member" : "Company", detail].filter(Boolean).join(", "),
      }))
    ),
    failed: groups.filter(({ hits }) => hits === null).map(({ label }) => label.toLowerCase()),
  }
}
