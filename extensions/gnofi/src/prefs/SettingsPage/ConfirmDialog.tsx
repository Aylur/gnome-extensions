import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"

interface ConfirmDialogProps extends DialogProps<boolean> {
  heading: string
  body?: string
  confirmText: string
  type?: "destructive" | "suggested" | "default"
}

const CANCEL = "cancel"
const CONFIRM = "confirm"

export default function ConfirmDialog({
  ref,
  resolve,
  heading,
  body,
  confirmText,
  type = "default",
}: ConfirmDialogProps) {
  const { gettext: t } = usePrefs()

  function init(self: Adw.AlertDialog) {
    self.add_response(CANCEL, t("Cancel"))
    self.add_response(CONFIRM, confirmText)
    self.set_response_appearance(CONFIRM, Adw.ResponseAppearance[type.toUpperCase()])
    ref(self)
  }

  return (
    <Adw.AlertDialog
      ref={init}
      onResponse={(_, res) => {
        if (res === CANCEL) resolve(false)
        if (res === CONFIRM) resolve(true)
      }}
      closeResponse={CANCEL}
      heading={heading}
      body={body}
      {...(type !== "destructive" && {
        defaultResponse: CONFIRM,
      })}
    />
  )
}
