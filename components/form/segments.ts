import type { MemberSegment } from "@/lib/service/HsService"

/** What a person does, called "Occupation" on screen. */
export const SEGMENT_OPTIONS: { value: MemberSegment; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "freelancer", label: "Freelancer" },
  { value: "remote_employee", label: "Remote employee" },
  { value: "entrepreneur", label: "Entrepreneur" },
  { value: "company_team", label: "Company team" },
  { value: "visiting_professional", label: "Visiting professional" },
  { value: "other", label: "Other" },
]
