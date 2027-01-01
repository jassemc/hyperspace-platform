import type { Metadata } from "next"
import { SignedInPage } from "../signed-in-page"

export const metadata: Metadata = { title: "No access" }

/** The login is right, but the API knows no staff member behind it (#75). */
export default function NoRolePage() {
  return (
    <SignedInPage
      title="No access to the back office"
      problem="this back office has no account for you yet, or the one it has is not a staff account, so none of its data is available."
    >
      Ask the owner to assign you a role, then reload this page.
    </SignedInPage>
  )
}
