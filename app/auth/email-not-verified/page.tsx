import type { Metadata } from "next"
import { SignedInPage } from "../signed-in-page"

export const metadata: Metadata = { title: "Email not verified" }

/** The API refuses everything until the address is confirmed. Logging in again would only loop. */
export default function EmailNotVerifiedPage() {
  return (
    <SignedInPage
      title="Confirm your email address"
      problem="the email address on this account has not been confirmed, so the back office will not show you any data."
    >
      Open the confirmation link in the email you received when the account was created, or ask the owner to confirm the
      account, then reload this page.
    </SignedInPage>
  )
}
