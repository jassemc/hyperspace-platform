import { createMember, updateMember } from "@/lib/service"
import type { MemberDto, NewPersonDto, UpdateMemberDto } from "@/lib/service/HsService"
import { samePhone } from "./new-person"

/** Someone a form added before the rest of it was saved. */
export interface AddedPerson {
  memberId: string
  /** Their details as they are on record. */
  person: NewPersonDto
}

const same = (one: string | undefined, other: string | undefined) =>
  Boolean(one) && one?.trim().toLowerCase() === other?.trim().toLowerCase()

const unchanged = (one: NewPersonDto, other: NewPersonDto) =>
  one.fullName === other.fullName && one.phone === other.phone && one.email === other.email

/** One detail in common: staff corrected the others. With none, they typed somebody else. */
const isCorrection = (now: NewPersonDto, before: NewPersonDto) =>
  same(now.fullName, before.fullName) || same(now.email, before.email) || samePhone(before.phone, now.phone ?? "")

/** Adds a new person. A second try does not add them again: it corrects what was typed differently. */
export async function addPerson(person: NewPersonDto, before?: AddedPerson): Promise<AddedPerson> {
  if (!before || !isCorrection(person, before.person)) {
    return { memberId: ((await createMember(person)) as MemberDto).id, person }
  }
  if (unchanged(person, before.person)) return before
  // A detail that was taken out goes too; the API clears it with null, which its type leaves out.
  const details = { fullName: person.fullName, phone: person.phone ?? null, email: person.email ?? null }
  await updateMember(before.memberId, details as unknown as UpdateMemberDto)
  return { memberId: before.memberId, person }
}
