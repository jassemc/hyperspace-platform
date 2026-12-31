import { newPersonGap, type NewPerson } from "@/components/form/new-person"

/** What someone still needs before they can be added, or null. Whoever is on record already keeps what they have. */
export const memberGap = (about: NewPerson, isNew: boolean): string | null => (isNew ? newPersonGap(about) : null)
