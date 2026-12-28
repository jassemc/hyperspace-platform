import Link from "next/link"
import { AuthCard } from "./auth-card"

export function BrokenLink() {
  return (
    <AuthCard title="Sorry, something went wrong.">
      <p className="text-sm text-muted-foreground">
        This link does not work. A link from an email works once, only for a short time, and in the browser that asked for it.
      </p>
      <div className="mt-4 flex gap-4 text-sm">
        <Link href="/auth/forgot-password" className="underline underline-offset-4">
          Get a new link
        </Link>
        <Link href="/auth/login" className="underline underline-offset-4">
          Login
        </Link>
      </div>
    </AuthCard>
  )
}
