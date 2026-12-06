import Link from "next/link"
import { LogoutButton } from "@/components/logout-button"

export const metadata = { title: "Email not verified" }

/**
 * An account whose Supabase email was never confirmed gets 401 from every
 * endpoint. Sending it to the login page loops, because the session is valid.
 */
export default function EmailNotVerifiedPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Confirm your email address</h1>
      <p className="text-muted-foreground">
        You are signed in, but the email address on this account has not been
        confirmed, so the back office will not show you any data.
      </p>
      <p className="text-muted-foreground">Signing in again will not change this.</p>
      <p className="text-muted-foreground">
        Open the confirmation link in the email you received when the account
        was created, or ask the owner to confirm the account, then reload this
        page.
      </p>
      <div className="flex items-center gap-3 pt-2">
        <Link href="/" className="text-sm underline underline-offset-4">
          Try again
        </Link>
        <LogoutButton />
      </div>
    </main>
  )
}
