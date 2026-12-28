import { redirect } from "next/navigation"
import { SETTINGS_TABS } from "./tabs"

export default function SettingsPage() {
  redirect(SETTINGS_TABS[0].url)
}
