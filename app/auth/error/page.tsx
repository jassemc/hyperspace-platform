import type { Metadata } from "next"
import { BrokenLink } from "../broken-link"

export const metadata: Metadata = { title: "This link does not work" }

/** Shows nothing from the address: anyone could write their own words there. */
export default function AuthErrorPage() {
  return <BrokenLink />
}
