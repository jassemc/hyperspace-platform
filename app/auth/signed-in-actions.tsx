import { LogoutButton } from "@/components/logout-button"
import { Button, buttonVariants } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

/** Which account this is about. On a shared computer it may be someone else's. */
export async function SignedInAs() {
  const { data } = await (await createClient()).auth.getClaims()
  const email = data?.claims.email
  if (!email) return null
  return (
    <p>
      You are logged in as <b className="font-bold wrap-anywhere text-foreground">{email}</b>.
    </p>
  )
}

export function SignedInActions() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="touch">
        {/* A full load, so that nothing remembered from before is shown. */}
        <a href="/today">Try again</a>
      </Button>
      <LogoutButton className={cn(buttonVariants({ variant: "outline", size: "touch" }))} />
    </div>
  )
}
