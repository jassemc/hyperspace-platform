import type { MemberSegment, NewPersonDto } from "@/lib/service/HsService"
import { asEnum } from "@/lib/search-params"
import { SEGMENT_OPTIONS } from "./segments"

/** Someone not on record yet, as typed so far. */
export interface NewPerson {
  fullName: string
  phone: string
  email: string
  /** Asked only where it decides the document. Empty while it is not known. */
  segment?: MemberSegment | ""
}

/** The API's `member_email_taken`: two people may have added the same person at once. */
export const EMAIL_TAKEN = "Someone already has this email. Search for them instead, or correct the email."

const WHOLE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const isWholeEmail = (value: string) => WHOLE_EMAIL.test(value.trim())

/** What was typed in the search, in the field it belongs to. */
export function personFrom(typed: string): NewPerson {
  const value = typed.trim()
  const person = { fullName: "", phone: "", email: "" }
  if (value.includes("@")) return { ...person, email: value }
  if (/^\+?[\d\s().-]+$/.test(value)) return { ...person, phone: value }
  return { ...person, fullName: value }
}

/** What a new person still needs before they can be saved, or null. */
export function newPersonGap(person: NewPerson | undefined): string | null {
  if (!person) return null
  const name = person.fullName.trim()
  if (!name) return "Enter the name of the new person."
  if (person.email.trim() && !isWholeEmail(person.email)) return "The email is not complete."
  if (!person.email.trim() && !person.phone.trim()) return `Enter a phone number or an email for ${name}.`
  return null
}

/** The new person a form carries, or undefined when someone on record was chosen. */
export function postedPerson(formData: FormData): NewPersonDto | undefined {
  if (!formData.has("newPersonName")) return undefined
  const read = (field: string) => String(formData.get(field) ?? "").trim()
  return {
    fullName: read("newPersonName"),
    phone: read("newPersonPhone") || undefined,
    email: read("newPersonEmail") || undefined,
  }
}

/** What the new person does, where the form asks for it. */
export const postedSegment = (formData: FormData): MemberSegment | undefined =>
  asEnum(String(formData.get("newPersonSegment") ?? ""), SEGMENT_OPTIONS.map(({ value }) => value))

const LOCAL_DIGITS = 8

/** The same number, however it is spaced and with or without the country code. */
export function samePhone(one: string | null | undefined, other: string): boolean {
  const digits = (phone: string) => phone.replace(/\D/g, "")
  const [a, b] = [digits(one ?? ""), digits(other)]
  return a.length >= LOCAL_DIGITS && b.length >= LOCAL_DIGITS && a.slice(-LOCAL_DIGITS) === b.slice(-LOCAL_DIGITS)
}
