"use client"

import Link from "next/link"
import { FormDialog } from "@/components/form/form-dialog"
import { Notice } from "@/components/form/notice"
import { Button } from "@/components/ui/button"
import { unfinishedText, type Unfinished } from "./sale-steps"

/** In place of the form of a sale that is saved but not fully billed, so nobody saves it twice. */
export function UnfinishedSale({
  title,
  description,
  unfinished,
  link,
  onClose,
}: Readonly<{
  title: string
  description: string
  unfinished: Unfinished[]
  /** Where to do the rest. */
  link: { href: string; label: string }
  onClose: () => void
}>) {
  return (
    <FormDialog
      small
      title={title}
      description={description}
      onClose={onClose}
      onSubmit={onClose}
      aside={
        <Button asChild size="touch" className="w-full">
          <Link href={link.href} prefetch={false} onClick={onClose}>
            {link.label}
          </Link>
        </Button>
      }
    >
      {unfinished.map((left) => (
        <Notice key={left.step}>{unfinishedText(left)}</Notice>
      ))}
    </FormDialog>
  )
}
