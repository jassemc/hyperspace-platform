"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { checkOutAction } from "./actions"

interface CheckoutButtonProps {
  checkinId: string
  memberName: string
}

export function CheckoutButton({ checkinId, memberName }: Readonly<CheckoutButtonProps>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const onCheckout = async () => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", checkinId)
      const result = await checkOutAction({}, formData)
      if (result.success) {
        toast.success(`${memberName} checked out`)
        router.refresh()
      } else {
        toast.error(result.error ?? "Failed to check out")
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      variant="outline"
      size="touch"
      disabled={pending}
      onClick={onCheckout}
      aria-label={`Check out ${memberName}`}
    >
      Check out
    </Button>
  )
}
