import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type AppUser = {
  name: string;
  email: string;
  id: string;
};

/**
 * The signed-in staff member, or a redirect to the login page.
 *
 * Runs in every section layout, which makes it the one place that sees
 * every authenticated page load — so it is also where an expired or
 * role-less session is turned into a destination rather than an empty
 * screen (#75 / S-11). `reason` reaches the login page so it can explain
 * itself instead of looking like an unprompted logout.
 *
 * Only the signed token is read: asking Supabase here held back every
 * page of another section, skeleton included. A deleted or banned user is
 * refused by the API, which does ask, and sent away by the page's loads.
 */
export async function getAuthenticatedUser(): Promise<AppUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login?reason=expired");
  }

  const { sub, email = "", user_metadata } = data.claims;
  return { id: sub, email, name: user_metadata?.full_name || email.split("@")[0] || "User" };
}
