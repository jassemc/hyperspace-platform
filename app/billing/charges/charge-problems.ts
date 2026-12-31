/** The API's refusals for changing or deleting a charge, in the UI's words. */
export const CHARGE_PROBLEMS: Record<string, string> = {
  charge_not_manual: "This charge was made by the app, for a booking or a membership. Change that instead.",
  charge_already_billed: "This charge is already on an invoice or receipt. Correct it with a credit note.",
  charge_not_found: "This charge no longer exists. Reload the page.",
  charge_moved: "Someone just put this charge on an invoice or took it off one. Reload the page and look again.",
}
