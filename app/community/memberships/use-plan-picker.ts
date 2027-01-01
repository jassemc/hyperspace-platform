"use client"

import { useEffect, useState } from "react"
import { periodWords } from "@/components/record/account"
import { formatHtAsTtc } from "@/lib/format"
import { getListPlans } from "@/lib/service"
import type { PlanDto } from "@/lib/service/HsService"

const option = (plan: PlanDto) => ({
  id: plan.id,
  title: plan.name,
  detail: `${formatHtAsTtc(plan.priceHt, plan.vatRate)} ${periodWords(plan)}`,
})

/** The plans on sale, searched and chosen by name. `picker` goes to a `SearchPicker`. */
export function usePlanPicker({ recurring = false }: { recurring?: boolean } = {}) {
  const [plans, setPlans] = useState<PlanDto[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [term, setTerm] = useState("")
  const [planId, setPlanId] = useState("")

  useEffect(() => {
    let cancelled = false
    getListPlans({ limit: 100, offset: 0, sort: "ASC", status: "active" })
      .then((page) => {
        const all = (page.results ?? []) as PlanDto[]
        if (!cancelled) setPlans(recurring ? all.filter(({ kind }) => kind === "recurring") : all)
      })
      .catch((failure) => {
        console.error("Failed to load the plans", failure)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [recurring])

  const plan = plans?.find(({ id }) => id === planId)
  const wanted = term.trim().toLowerCase()
  const options = (plans ?? []).filter(({ name }) => name.toLowerCase().includes(wanted)).map(option)
  const message = () => {
    if (failed) return "The plans could not be loaded. Close the form and open it again."
    if (plans === null) return "Loading the plans…"
    if (plans.length === 0) return "No plan is on sale. Plans are added under Billing."
    return options.length === 0 ? `No plan called “${term.trim()}”.` : null
  }

  return {
    plan,
    planId,
    picker: {
      placeholder: "Name of a plan",
      chosen: plan ? option(plan) : null,
      onChoose: ({ id }: { id: string }) => {
        setTerm("")
        setPlanId(id)
      },
      onClear: () => setPlanId(""),
      term,
      onTermChange: setTerm,
      options,
      message: message(),
    },
  }
}
