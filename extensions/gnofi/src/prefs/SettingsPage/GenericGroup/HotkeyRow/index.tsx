import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { type Accessor } from "gnim"
import HotkeyDialog from "./HotkeyDialog"

export default function HotkeyRow(props: {
  title: string
  subtitle: string
  hotkey: Accessor<string[]>
  onChange: (accel: string[]) => void
}) {
  const accel = props.hotkey.as(([accel = ""]) => accel)
  const { gettext: t, openDialog } = usePrefs()

  return (
    <Adw.ActionRow
      title={props.title}
      subtitle={props.subtitle}
      activatable
      onActivated={async () => {
        const accel = await openDialog(HotkeyDialog)
        if (accel) props.onChange([accel])
      }}
    >
      <Gtk.Box slot="suffix" spacing={6}>
        <Gtk.Label class="dimmed" label={t("Disabled")} visible={accel.as((a) => !a)} />
        <Gtk.ShortcutsShortcut
          hexpand
          halign={Gtk.Align.END}
          accelerator={accel}
          visible={accel.as(Boolean)}
        />
        <Gtk.Button
          valign={Gtk.Align.CENTER}
          class="flat"
          iconName="edit-clear-symbolic"
          onClicked={() => props.onChange([])}
          tooltipText={t("Disable Hotkey")}
          visible={accel.as(Boolean)}
        />
      </Gtk.Box>
    </Adw.ActionRow>
  )
}
