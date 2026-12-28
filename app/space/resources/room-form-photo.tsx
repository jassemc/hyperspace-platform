"use client"

import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import Image from "next/image"
import { ImagePlus, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { focusRing } from "@/components/form/form-section"
import { firstPhoto, PHOTO_TYPES, readyToSend } from "./room-photo"

const CANNOT_USE = "This file cannot be used. Choose a photo in JPG, PNG or WebP."

/** The photo a room will have once the form is saved. */
export function useRoomPhoto(savedUrl: string | null | undefined) {
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null)
  const [removed, setRemoved] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  /** Only the file chosen last counts, however long an earlier one takes. */
  const turn = useRef(0)

  const url = picked?.url
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  const choose = async (files: Iterable<File>) => {
    const mine = ++turn.current
    const photo = firstPhoto(files)
    setProblem(photo ? null : CANNOT_USE)
    setPreparing(Boolean(photo))
    if (!photo) return
    try {
      const file = await readyToSend(photo)
      if (mine === turn.current) setPicked({ file, url: URL.createObjectURL(file) })
    } catch (error) {
      console.warn("The photo could not be read", error)
      if (mine === turn.current) setProblem(CANNOT_USE)
    } finally {
      if (mine === turn.current) setPreparing(false)
    }
  }

  const remove = () => {
    turn.current++
    setPreparing(false)
    setProblem(null)
    setPicked(null)
    setRemoved(true)
  }

  return {
    shown: url ?? (removed ? null : savedUrl) ?? null,
    changed: Boolean(picked) || (removed && Boolean(savedUrl)),
    preparing,
    problem,
    choose,
    remove,
    /** Puts it with the answers of the form. */
    addTo: (data: FormData) => {
      if (picked) data.set("photo", picked.file)
      else if (removed && savedUrl) data.set("removePhoto", "true")
    },
  }
}

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false

/**
 * Whether a file is being dragged over the page. One let go beside the drop
 * area does nothing, where the browser would open it and lose the form.
 */
function useFileDrag() {
  const [dragging, setDragging] = useState(false)
  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setDragging(true)
    }
    const leave = (event: DragEvent) => {
      // Moving between two elements also leaves one; only out of the window has no next.
      if (!event.relatedTarget) setDragging(false)
    }
    const drop = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault()
      setDragging(false)
    }
    window.addEventListener("dragover", over)
    window.addEventListener("dragleave", leave)
    window.addEventListener("drop", drop)
    return () => {
      window.removeEventListener("dragover", over)
      window.removeEventListener("dragleave", leave)
      window.removeEventListener("drop", drop)
    }
  }, [])
  return dragging
}

/** The photo at the top of the form: dropped on it, or chosen. */
export function RoomFormPhoto({ photo }: Readonly<{ photo: ReturnType<typeof useRoomPhoto> }>) {
  const { shown, changed, preparing, problem, choose, remove } = photo
  const dragging = useFileDrag()
  const area = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const pick = () => input.current?.click()

  return (
    <section aria-label="Photo">
      <div
        ref={area}
        onDrop={(event) => {
          if (event.dataTransfer.types.includes("Files")) void choose(event.dataTransfer.files)
        }}
        className="relative h-52 overflow-hidden rounded-xl sm:h-60"
      >
        {shown ? (
          <>
            {/* From the public bucket or this computer, so the host is not known at build time. */}
            <Image src={shown} alt="Photo of the room" fill unoptimized className="object-cover" sizes="40rem" />
            <div className="absolute inset-x-3 bottom-3 flex justify-end gap-2">
              <Button type="button" variant="outline" size="touch" className="bg-background" onClick={pick}>
                <Upload aria-hidden="true" />
                Replace
              </Button>
              <Button
                type="button"
                variant="outline"
                size="touch"
                className="bg-background text-destructive hover:text-destructive"
                onClick={() => {
                  flushSync(remove)
                  area.current?.querySelector("button")?.focus()
                }}
              >
                <Trash2 aria-hidden="true" />
                Remove
              </Button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={pick}
            className={cn(
              "flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/40 bg-secondary px-4 text-center transition-colors hover:border-primary",
              focusRing
            )}
          >
            <ImagePlus aria-hidden="true" className="mb-2 size-9 text-primary" />
            <span className="text-lg font-bold">
              <span className="pointer-coarse:hidden">Drag a photo here, or </span>
              <span className="text-primary underline underline-offset-4 pointer-coarse:hidden">choose one</span>
              <span className="hidden text-primary pointer-coarse:inline">Add a photo</span>
            </span>
            <span className="text-sm text-muted-foreground">JPG, PNG or WebP. The website shows it with the room.</span>
          </button>
        )}
        {(dragging || preparing) && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl border-2 border-primary bg-secondary text-lg font-bold text-primary">
            {dragging ? `Drop it here${shown ? " to replace the photo" : ""}` : "Getting the photo ready…"}
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        aria-label="Photo file"
        accept={PHOTO_TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          // Emptied, so that the same file can be chosen again.
          event.target.value = ""
          if (files.length > 0) void choose(files)
        }}
      />
      {problem ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{problem}</p>
      ) : (
        <p role="status" className="mt-2 text-sm text-muted-foreground empty:hidden">
          {changed && !preparing && (shown ? "This photo is saved with the form." : "The photo goes when you save the form.")}
        </p>
      )}
    </section>
  )
}
