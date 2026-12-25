import { redirect } from "next/navigation"

/** The old landing page; bookmarks and the login screen may still ask for it. */
export default function DashboardPage() {
  redirect("/today")
}
