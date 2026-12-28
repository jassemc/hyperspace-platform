import Image from "next/image"

/** The same logo as on the website and the booking page. It needs a name from what is around it. */
export function Logo() {
  return <Image src="/logo.png" alt="" width={43} height={48} priority className="h-12 w-auto" />
}
