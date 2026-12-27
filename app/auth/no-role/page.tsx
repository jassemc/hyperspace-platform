import type { Metadata } from "next"
import { AuthHeading } from "../auth-heading"
import { SignedInActions, SignedInAs } from "../signed-in-actions"

export const metadata: Metadata = { title: "No access yet" }

/** The login is right, but the API knows no staff member with a role behind it (#75). */
export default function NoRolePage() {
  return (
    <>
      <AuthHeading title="No access yet">
        <SignedInAs />
        <p>This account is not set up for the staff app. Ask the owner to give it a role, then try again.</p>
      </AuthHeading>
      <SignedInActions />
    </>
  )
}
