"use client"

import { useEffect, useState } from "react"
import { getMember } from "@/lib/service"
import type { MemberDto } from "@/lib/service/HsService"

/** Whether this person's occupation is student. False until it is known, and when it could not be loaded. */
export function useIsStudent(memberId?: string): boolean {
  // Kept with the person it is about, so nobody gets another's answer.
  const [answer, setAnswer] = useState<{ of: string; student: boolean } | null>(null)

  useEffect(() => {
    if (!memberId) return
    let cancelled = false
    getMember(memberId)
      .then((member) => !cancelled && setAnswer({ of: memberId, student: (member as MemberDto).segment === "student" }))
      .catch((error) => console.error("Failed to load the occupation of the person", error))
    return () => {
      cancelled = true
    }
  }, [memberId])

  return answer !== null && answer.of === memberId && answer.student
}
