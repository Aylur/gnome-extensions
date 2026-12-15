import Adw from "gi://Adw"
import { createState, effect, onCleanup, Portal, With, type GnimNode } from "gnim"

export interface DialogProps<Result> {
  ref(dialog: Adw.Dialog | Adw.NavigationPage): void
  resolve(result: Result): void
}

export interface DialogComponent<Result> {
  (props: DialogProps<Result>): GnimNode
}

export function createDialogHost(window: Adw.PreferencesWindow) {
  const [dialog, setDialog] = createState<{ Component(): GnimNode } | null>(null)

  function openDialog<T>(Dialog: DialogComponent<T>) {
    return new Promise<T | null>((resolve) => {
      setDialog({
        Component() {
          let dialog: Adw.Dialog | Adw.NavigationPage

          effect(() => {
            if (dialog instanceof Adw.Dialog) {
              dialog.present(window)
            }
            if (dialog instanceof Adw.NavigationPage) {
              window.push_subpage(dialog)
            }
          })

          onCleanup(() => {
            if (dialog instanceof Adw.Dialog && dialog.is_visible()) {
              dialog.close()
              resolve(null)
            }
            if (dialog instanceof Adw.NavigationPage && dialog.is_visible()) {
              window.pop_subpage()
              resolve(null)
            }
          })

          return (
            <Dialog
              ref={(self) => (dialog = self)}
              resolve={(result) => {
                resolve(result)
                if (dialog.is_visible()) {
                  if (dialog instanceof Adw.Dialog) dialog.close()
                  if (dialog instanceof Adw.NavigationPage) window.pop_subpage()
                }
                setDialog(null)
              }}
            />
          )
        },
      })
    })
  }

  return {
    openDialog,
    DialogHost: () => (
      <Portal>
        <With value={dialog}>{(dialog) => dialog && <dialog.Component />}</With>
      </Portal>
    ),
  }
}
