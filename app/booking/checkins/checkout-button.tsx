"use client"

import { useState, type ComponentProps } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { checkOutAction, leavingTermsAction } from "./actions"
import { costsMore, type LeavingTerms } from "./leaving"
import type { Visit } from "./leaving-form"

const LeavingForm = dynamic(() => import("./leaving-form").then((m) => m.LeavingForm))

/**
 * Checks out with one click, and asks first when that would use a second
 * half-day. For a visit that is over it always opens the form. Draw `form`
 * beside whatever calls `start`.
 */
export function useLeaving(visit: Visit | null) {
  const [pending, setPending] = useState(false)
  const [terms, setTerms] = useState<LeavingTerms | null>(null)

  const start = async () => {
    if (!visit) return
    setPending(true)
    try {
      const answer = await leavingTermsAction(visit.id)
      if (!answer) {
        toast.error("Could not check what this visit costs. Try again.")
        return
      }
      if (visit.checkedOutAt || costsMore(answer, new Date())) {
        setTerms(answer)
        return
      }
      const formData = new FormData()
      formData.set("id", visit.id)
      const result = await checkOutAction({}, formData)
      if (result.success) toast.success(`${visit.memberName} checked out`)
      else toast.error(result.error ?? "Failed to check out")
    } catch {
      toast.error("No answer came back. Check the list before you try again.")
    } finally {
      setPending(false)
    }
  }

  const form = visit && terms ? <LeavingForm visit={visit} terms={terms} onClose={() => setTerms(null)} /> : null
  return { pending, start, form }
}

export function CheckoutButton({
  visit,
  look,
}: Readonly<{ visit: Visit; look?: Pick<ComponentProps<typeof Button>, "variant" | "size" | "className"> }>) {
  const { pending, start, form } = useLeaving(visit)
  const over = Boolean(visit.checkedOutAt)

  return (
    <>
      <Button
        variant={over ? "ghost" : "outline"}
        size="touch"
        {...look}
        disabled={pending}
        onClick={start}
        aria-label={over ? `Correct the time ${visit.memberName} left` : `Check out ${visit.memberName}`}
      >
        {over ? "Correct time" : "Check out"}
      </Button>
      {form}
    </>
  )
}
