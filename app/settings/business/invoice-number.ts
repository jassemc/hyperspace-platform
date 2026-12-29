import { businessToday } from "@/lib/format"

/** What a number with this prefix looks like. The API stores the prefix in upper case. */
export const exampleNumber = (prefix: string) => `${prefix.trim().toUpperCase()}-${businessToday().slice(0, 4)}-0042`
