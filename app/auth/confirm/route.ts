import type { EmailOtpType } from "@supabase/supabase-js"
import { redirect } from "next/navigation"
import type { NextRequest } from "next/server"
import { nextPath } from "@/lib/auth/next-path"
import { createClient } from "@/lib/supabase/server"

export async function GET({ nextUrl: { searchParams } }: NextRequest) {
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null

  if (token_hash && type) {
    const { error } = await (await createClient()).auth.verifyOtp({ type, token_hash })
    if (!error) redirect(nextPath(searchParams.get("next"), { allowAuth: true }))
    console.warn("An email link was refused", error.code)
  }
  redirect("/auth/error")
}
