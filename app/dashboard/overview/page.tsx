import { redirect } from "next/navigation"

/** Overview became Today. */
export default function OverviewPage() {
  redirect("/today")
}
