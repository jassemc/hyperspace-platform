/** What the browser can open. The API only takes JPG and PNG, so the rest is turned into JPG. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]

const LONGEST_SIDE = 1920
/** A form may post 1 MB in all. */
const MOST_BYTES = 800_000

export const firstPhoto = (files: Iterable<File>): File | null =>
  [...files].find(({ type }) => PHOTO_TYPES.includes(type)) ?? null

/** The size of a picture whose longest side is at most `longest`, in its own shape. */
export function fitWithin(width: number, height: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** A photo small enough to be sent. Rejects when the file is no picture after all. */
export async function readyToSend(file: File): Promise<File> {
  const picture = await createImageBitmap(file)
  try {
    if (file.size <= MOST_BYTES && file.type !== "image/webp") return file
    const canvas = document.createElement("canvas")
    for (const longest of [LONGEST_SIDE, 1280, 800]) {
      Object.assign(canvas, fitWithin(picture.width, picture.height, longest))
      const context = canvas.getContext("2d")
      if (!context) break
      // JPG has no see-through parts; they would turn black.
      context.fillStyle = "#fff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(picture, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.85, 0.7]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
        if (blob && blob.size <= MOST_BYTES) return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.jpg`, { type: "image/jpeg" })
      }
    }
    throw new Error("The photo could not be made small enough")
  } finally {
    picture.close()
  }
}
