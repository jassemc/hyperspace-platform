"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, newSlug, num, problem, text, textList, textOrNull } from "@/lib/action-state"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { archivePlan, createPlan, getPlan, unarchivePlan, updatePlan } from "@/lib/service"
import type { PlanDto, PlanKind, UpdatePlanDto } from "@/lib/service/HsService"
import { withoutUnchangedTerms, type PlanTerms } from "./plan-changes"
import { readBenefits } from "./plan-includes"

/** One plan on its own, for a link to one that is not in the list. */
export async function openPlanAction(id: string): Promise<PlanDto | null> {
  return loadOrNull("the plan", getPlan(id) as Promise<PlanDto>)
}

function planFields(formData: FormData) {
  const kind = text(formData, "kind") as PlanKind | undefined
  return {
    name: text(formData, "name"),
    kind,
    // The API refuses a cycle on a one-time plan.
    cycleMonths: kind === "recurring" ? num(formData, "cycleMonths") : undefined,
    priceHt: num(formData, "priceHt"),
    vatRate: num(formData, "vatRate"),
    // Emptied amounts are none, not "as it was".
    deposit: num(formData, "deposit") ?? 0,
    setupFee: num(formData, "setupFee") ?? 0,
    cancellationDays: num(formData, "cancellationDays") ?? 0,
    hidden: formData.get("hidden") === "on",
    extraIds: textList(formData, "extraIds"),
    benefits: readBenefits(text(formData, "benefits")),
  }
}

function readBefore(formData: FormData): PlanTerms {
  try {
    return JSON.parse(text(formData, "before") ?? "{}") as PlanTerms
  } catch {
    return {}
  }
}

export async function createPlanAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { name, kind, priceHt, ...fields } = planFields(formData)
    if (!name) return { success: false, error: "Give it a name." }
    if (!kind) return { success: false, error: "Choose how often it is paid." }
    if (priceHt === undefined || priceHt < 0) return { success: false, error: "Enter a price of 0 or more." }
    if (kind === "recurring" && !fields.cycleMonths) return { success: false, error: "Enter the months between payments." }

    await createPlan({
      name,
      slug: newSlug(formData, name),
      kind,
      priceHt,
      ...fields,
      code: text(formData, "code"),
      categoryId: text(formData, "categoryId"),
      description: text(formData, "description"),
      rateDiscountIds: textList(formData, "rateDiscountIds"),
    })
    revalidatePath("/space/plan")
    return { success: true }
  } catch (error) {
    return problem(error, "The plan could not be saved.")
  }
}

export async function updatePlanAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The plan is missing. Reload the page." }
    const fields = planFields(formData)
    if (fields.kind === "recurring" && !fields.cycleMonths) return { success: false, error: "Enter the months between payments." }

    const data = {
      ...withoutUnchangedTerms(fields, readBefore(formData)),
      code: textOrNull(formData, "code"),
      categoryId: textOrNull(formData, "categoryId"),
      description: textOrNull(formData, "description"),
      rateDiscountIds: textList(formData, "rateDiscountIds"),
    }
    await updatePlan(id, data as UpdatePlanDto)
    revalidatePath("/space/plan")
    return { success: true }
  } catch (error) {
    return problem(error, "The plan could not be saved.")
  }
}

/** Takes a plan off sale. Memberships on it go on. */
export async function archivePlanAction(id: string): Promise<ActionState> {
  try {
    await archivePlan(id)
    revalidatePath("/space/plan")
    // Rooms list the plans they offer.
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    return problem(error, "The plan could not be taken off sale.")
  }
}

export type SellAgainState = ActionState & { code?: string | null }

/** Puts a plan that is no longer sold back on sale. `code` is the one it has now. */
export async function unarchivePlanAction(id: string): Promise<SellAgainState> {
  try {
    const { code } = await unarchivePlan(id)
    revalidatePath("/space/plan")
    return { success: true, code }
  } catch (error) {
    return problem(error, "The plan could not be put on sale again.")
  }
}
