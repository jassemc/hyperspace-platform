import type { Metadata } from "next"
import { AuthHeading } from "../auth-heading"
import { SignedInActions, SignedInAs } from "../signed-in-actions"

export const metadata: Metadata = { title: "Confirm your email" }

/** The API refuses everything until the address is confirmed. Logging in again would only loop. */
export default function EmailNotVerifiedPage() {
  return (
    <>
      <AuthHeading title="Confirm your email">
        <SignedInAs />
        <p>Open the link in the email you received when the account was made, or ask the owner to confirm it. Then try again.</p>
      </AuthHeading>
      <SignedInActions />
    </>
  )
}
