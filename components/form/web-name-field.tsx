import { TextField } from "./fields"

/** The name code uses to find this. Posts `slug`; most people never touch it. */
export function WebNameField({ slug }: Readonly<{ slug?: string }>) {
  return (
    <TextField
      name="slug"
      label="Name used by the website"
      defaultValue={slug}
      placeholder="Made from the name"
      hint={slug ? "Changing it can break links on the website." : "Small letters, digits and _. Empty makes it from the name."}
      maxLength={64}
    />
  )
}
