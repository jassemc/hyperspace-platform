import { createMember } from "@/lib/service"
import type { CreateMemberDto, MemberDto, NewPersonDto } from "@/lib/service/HsService"

/** Someone a form added before the rest of it was saved. */
export interface AddedPerson {
  memberId: string
  typed: string
}

/** Adds a new person, but not again when a second try posts the same details. */
export async function addPerson(person: NewPersonDto & Pick<CreateMemberDto, "segment">, before?: AddedPerson): Promise<AddedPerson> {
  const typed = JSON.stringify(person)
  if (before?.typed === typed) return before
  return { memberId: ((await createMember(person)) as MemberDto).id, typed }
}
