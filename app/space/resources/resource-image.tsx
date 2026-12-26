"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { deleteResourceImageAction, uploadResourceImageAction } from "./actions"

interface ResourceImageProps {
  resourceId: string
  imageUrl?: string | null
}

/**
 * The catalog photo is stored by its own endpoint, not with the resource body —
 * so it uploads immediately rather than waiting for the form to be submitted.
 * That also means it is only offered once the resource exists.
 */
export function ResourceImage({ resourceId, imageUrl }: Readonly<ResourceImageProps>) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<"upload" | "delete" | null>(null)

  const onPick = async (file: File | undefined) => {
    if (!file) return
    setPending("upload")
    try {
      const formData = new FormData()
      formData.set("id", resourceId)
      formData.set("file", file)

      const result = await uploadResourceImageAction({}, formData)
      if (result.success) {
        toast.success("Photo saved")
        router.refresh()
      } else {
        toast.error(result.error ?? "The photo could not be saved.")
      }
    } finally {
      setPending(null)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const onRemove = async () => {
    setPending("delete")
    try {
      const formData = new FormData()
      formData.set("id", resourceId)

      const result = await deleteResourceImageAction({}, formData)
      if (result.success) {
        toast.success("Photo removed")
        router.refresh()
      } else {
        toast.error(result.error ?? "The photo could not be removed.")
      }
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-lg font-bold">Photo</p>
      <p className="text-sm text-muted-foreground">The website shows it. It is saved right away, in JPG or PNG.</p>

      {imageUrl ? (
        <div className="relative h-48 w-full max-w-md overflow-hidden rounded-md border">
          {/* Served from the public bucket, so the host is not known at build time. */}
          <Image
            src={imageUrl}
            alt="The room"
            fill
            unoptimized
            className="object-cover"
            sizes="448px"
          />
        </div>
      ) : (
        <div className="flex h-36 w-full max-w-md items-center justify-center rounded-lg border border-dashed text-muted-foreground">
          No photo yet
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="touch"
          disabled={pending !== null}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="mr-2 h-4 w-4" />
          {pending === "upload" ? "Uploading…" : imageUrl ? "Replace photo" : "Add a photo"}
        </Button>

        {imageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="touch"
            className="text-destructive"
            disabled={pending !== null}
            onClick={onRemove}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {pending === "delete" ? "Removing…" : "Remove photo"}
          </Button>
        )}
      </div>
    </div>
  )
}
