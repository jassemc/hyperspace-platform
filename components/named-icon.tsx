import type { ReactNode } from "react"
import { Armchair, Building2, DoorClosed, LampDesk, Laptop, Mic, Phone, Sofa, Users, type LucideIcon } from "lucide-react"

/** The drawings of the booking page, by the name the API keeps. */
const SCREEN = (
  <>
    <rect x="3" y="5" width="18" height="12" rx="1.5" />
    <path d="M9 20h6M12 17v3" />
  </>
)

const WHITEBOARD = (
  <>
    <rect x="3" y="4" width="18" height="12" rx="1.5" />
    <path d="M7 19l2-3M17 19l-2-3" />
    <path d="M7 10l3-3 3 3 4-4" />
  </>
)

const PATHS: Record<string, ReactNode> = {
  wifi: (
    <>
      <path d="M2.5 9a15 15 0 0 1 19 0" />
      <path d="M5.5 12.5a10.5 10.5 0 0 1 13 0" />
      <path d="M8.5 16a6 6 0 0 1 7 0" />
      <circle cx="12" cy="19.3" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  coffee: (
    <>
      <path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9Z" />
      <path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2" />
      <path d="M7 5.5c0-.8.8-.8.8-1.6M11 5.5c0-.8.8-.8.8-1.6" />
    </>
  ),
  screen: SCREEN,
  whiteboard: WHITEBOARD,
  ac: (
    <>
      <path d="M12 3v18M3 12h18" />
      <path d="M12 3l3 3M12 3 9 6M12 21l3-3M12 21l-3-3M3 12l3 3M3 12l3-3M21 12l-3 3M21 12l-3-3" />
    </>
  ),
  printer: (
    <>
      <path d="M7 8V4h10v4" />
      <rect x="4" y="8" width="16" height="8" rx="1.5" />
      <path d="M7 13h10v7H7z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="1.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  kitchen: (
    <>
      <path d="M5 3v8M8 3v8M6.5 11v10M6.5 3v4" />
      <path d="M15 12c0-5 1.5-9 3.5-9V21M15 12h3.5M15 12V3" />
    </>
  ),
  soundproof: (
    <>
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M17 9a4.5 4.5 0 0 1 0 6" />
      <path d="M19.5 6.5a8.5 8.5 0 0 1 0 11" />
    </>
  ),
  parking: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9.5 16.5V8h3.5a2.5 2.5 0 0 1 0 5H9.5" />
    </>
  ),
  monitor: SCREEN,
  tv: SCREEN,
  presentation: WHITEBOARD,
  "air-vent": (
    <>
      <path d="M6 12H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 8h12M9 12v6a2 2 0 0 1-4 0M15 12v7a2 2 0 0 0 4 0" />
    </>
  ),
  projector: (
    <>
      <path d="M4 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM12 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 12h.01M6 17v2M18 17v2" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2zM19 17v4M17 19h4" />
    </>
  ),
  "plug-zap": (
    <>
      <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />
    </>
  ),
  mailbox: (
    <>
      <path d="M2 18V9a4 4 0 0 1 8 0v9zM6 5h12a4 4 0 0 1 4 4v9H10M15 9h3v3M13 18v3" />
    </>
  ),
  car: (
    <>
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 17h6M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />
    </>
  ),
}

/** Drawings for rooms and desks. The booking page does not have these, so an amenity cannot use them. */
const ROOMS: Record<string, LucideIcon> = {
  "door-closed": DoorClosed,
  armchair: Armchair,
  "lamp-desk": LampDesk,
  laptop: Laptop,
  sofa: Sofa,
  users: Users,
  phone: Phone,
  mic: Mic,
  building: Building2,
}

export interface IconChoice {
  value: string
  label: string
}

/** The drawings to choose from for an amenity, each once, by the name the API already uses for it. */
export const AMENITY_ICONS = [
  { value: "wifi", label: "Wi-Fi" },
  { value: "monitor", label: "Screen" },
  { value: "projector", label: "Projector" },
  { value: "presentation", label: "Whiteboard" },
  { value: "plug-zap", label: "Power" },
  { value: "printer", label: "Printer" },
  { value: "coffee", label: "Coffee" },
  { value: "kitchen", label: "Kitchen" },
  { value: "air-vent", label: "Air vent" },
  { value: "ac", label: "Cooling" },
  { value: "soundproof", label: "Sound" },
  { value: "sparkles", label: "Cleaning" },
  { value: "lock", label: "Lock" },
  { value: "mailbox", label: "Mail" },
  { value: "car", label: "Car" },
  { value: "parking", label: "Parking sign" },
  { value: "users", label: "People" },
] satisfies IconChoice[]

/** Those for a room type: its own ones, and what else a room can be about. */
export const ROOM_ICONS = [
  { value: "door-closed", label: "Door" },
  { value: "armchair", label: "Armchair" },
  { value: "lamp-desk", label: "Desk" },
  { value: "laptop", label: "Laptop" },
  { value: "sofa", label: "Sofa" },
  { value: "users", label: "People" },
  { value: "phone", label: "Phone" },
  { value: "mic", label: "Studio" },
  { value: "building", label: "Building" },
  ...AMENITY_ICONS.filter(({ value }) => ["presentation", "monitor", "projector", "coffee", "kitchen", "lock", "car"].includes(value)),
] satisfies IconChoice[]

/** Whether two names give the same drawing: "tv" and "monitor" do. */
export function sameIcon(one?: string | null, other?: string | null): boolean {
  if ((one ?? "") === (other ?? "")) return true
  return Boolean(one && other && PATHS[one] && PATHS[one] === PATHS[other])
}

/** The drawing with this name. An unknown name gives the hexagon. */
export function NamedIcon({ icon, className }: Readonly<{ icon?: string | null; className?: string }>) {
  const Room = icon ? ROOMS[icon] : undefined
  if (Room) return <Room strokeWidth={1.7} className={className} aria-hidden="true" />
  const path = icon ? PATHS[icon] : undefined
  if (!path) {
    return (
      <svg viewBox="0 0 100 115" className={className} aria-hidden="true">
        <path
          d="M50 6 L91 30 V84 L50 109 L9 84 V30 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth={8}
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {path}
    </svg>
  )
}
