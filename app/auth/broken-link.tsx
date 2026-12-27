import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AuthHeading, textLink } from "./auth-heading"

export function BrokenLink() {
  return (
    <>
      <AuthHeading title="This link does not work">
        <p>A link from an email works once, only for a short time, and in the browser that asked for it.</p>
      </AuthHeading>
      <div className="grid justify-items-start gap-3">
        <Button asChild size="touch">
          <Link href="/auth/forgot-password">Get a new link</Link>
        </Button>
        <Link href="/auth/login" className={textLink}>
          Back to log in
        </Link>
      </div>
    </>
  )
}
