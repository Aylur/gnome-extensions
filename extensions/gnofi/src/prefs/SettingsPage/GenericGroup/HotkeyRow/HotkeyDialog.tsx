import { enterKeyboardShortcutIcon } from "#/prefs/data"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gdk from "gi://Gdk"
import Gtk from "gi://Gtk"
import { createState } from "gnim"

// TODO:
// - check for conflicts
export default function HotkeyDialog({ ref, resolve }: DialogProps<string | null>) {
  const { window, gettext: t } = usePrefs()
  const { SUPER_MASK, ALT_MASK, CONTROL_MASK, SHIFT_MASK } = Gdk.ModifierType
  const [accel, setAccel] = createState("")

  function onPressed(
    _: Gtk.EventControllerKey,
    keyval: number,
    _code: number,
    state: Gdk.ModifierType,
  ) {
    if (keyval === Gdk.KEY_Escape) {
      resolve(null)
      return false
    }

    if (keyval === Gdk.KEY_BackSpace) {
      resolve("")
      return false
    }

    const key = Gdk.keyval_name(keyval)
    const supr = (state & SUPER_MASK) === SUPER_MASK
    const ctrl = (state & CONTROL_MASK) === CONTROL_MASK
    const alt = (state & ALT_MASK) === ALT_MASK
    const shift = (state & SHIFT_MASK) === SHIFT_MASK

    let keystr = ""

    if (ctrl) keystr += "<Ctrl>"
    if (supr) keystr += "<Super>"
    if (alt) keystr += "<Alt>"
    if (shift) keystr += "<Shift>"

    setAccel(keystr + key)
    return true
  }

  function close() {
    const toplevel = window.get_surface() as Gdk.Toplevel
    toplevel.restore_system_shortcuts()
    resolve(null)
  }

  function init(dialog: Adw.Dialog) {
    const toplevel = window.get_surface() as Gdk.Toplevel
    toplevel.inhibit_system_shortcuts(null)
    ref(dialog)
  }

  return (
    <Adw.Dialog
      ref={init}
      onClosed={close}
      title={t("Modify Hotkey")}
      contentWidth={400}
      contentHeight={300}
    >
      <Adw.ToolbarView>
        <Gtk.HeaderBar slot="top" showTitleButtons={accel.as((a) => !a)}>
          <Gtk.Button
            slot="start"
            label={t("Cancel")}
            onClicked={() => resolve(null)}
            visible={accel.as(Boolean)}
          />
          <Adw.WindowTitle slot="title" title={t("Modify Hotkey")} />
          <Gtk.Button
            slot="end"
            class="suggested-action"
            label={t("Apply")}
            onClicked={() => resolve(accel())}
            visible={accel.as(Boolean)}
          />
        </Gtk.HeaderBar>
        <Gtk.Box
          valign={Gtk.Align.CENTER}
          orientation={Gtk.Orientation.VERTICAL}
          spacing={12}
          marginTop={32}
          marginBottom={32}
          marginStart={32}
          marginEnd={32}
        >
          <Gtk.Label label={t("Enter a new shortcut")} visible={accel.as((a) => !a)} />
          <Gtk.Image
            pixelSize={156}
            gicon={enterKeyboardShortcutIcon()}
            visible={accel.as((a) => !a)}
          />
          <Gtk.ShortcutsShortcut
            vexpand
            halign={Gtk.Align.CENTER}
            visible={accel.as(Boolean)}
            accelerator={accel}
          />
          <Gtk.Label
            wrap
            maxWidthChars={30}
            xalign={0.5}
            halign={Gtk.Align.CENTER}
            label={t("Press Esc to cancel or Backspace to disable the keyboard shortcut")}
          />
        </Gtk.Box>
      </Adw.ToolbarView>
      <Gtk.EventControllerKey onKeyPressed={onPressed} />
    </Adw.Dialog>
  )
}
