import type { MouseEvent } from "react"

const CONTROLS = "a, button, input, select, textarea, label, [role=menuitem]"

/**
 * Whether a click was meant for the row itself. Not when it hit a control in it,
 * ended a text selection, or came from a menu or dialog: React passes those up
 * to the row although they are drawn elsewhere on the page.
 */
export function isRowClick(event: MouseEvent<HTMLElement>): boolean {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  const target = event.target as Element
  if (!event.currentTarget.contains(target) || target.closest(CONTROLS)) return false
  return !window.getSelection()?.toString()
}
