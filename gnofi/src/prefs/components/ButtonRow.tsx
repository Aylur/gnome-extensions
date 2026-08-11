import Gtk from "gi://Gtk"
import Adw from "gi://Adw"
import Pango from "gi://Pango"
import { effect, onCleanup, prop, type GnimNode, type MaybeAccessor } from "gnim"

// Adw.ButtonRow was introduced in 1.6, but we support 1.5
export default function ButtonRow(props: {
  onActivated?: () => void
  startIconName?: MaybeAccessor<string>
  title?: MaybeAccessor<string>
  children?: GnimNode
}) {
  let row: Adw.PreferencesRow
  let label: Gtk.Label

  const startIconName = prop(props.startIconName)
  const title = prop(props.title, "")

  effect(() => {
    label.mnemonicWidget = row
    const parent = row.get_parent()
    if (parent instanceof Gtk.ListBox) {
      const activateHandler = parent.connect("row-activated", (_, activatedRow) => {
        if (activatedRow === row) {
          props.onActivated?.()
        }
      })
      onCleanup(() => {
        parent.disconnect(activateHandler)
      })
    }
  })

  return (
    <Adw.PreferencesRow
      activatable
      accessibleRole={Gtk.AccessibleRole.BUTTON}
      ref={(self) => (row = self)}
    >
      <Gtk.Box halign={Gtk.Align.CENTER} spacing={6} marginTop={10} marginBottom={10}>
        <Gtk.Image
          visible={startIconName.as(Boolean)}
          iconName={startIconName.as((i) => i ?? "image-missing")}
          accessibleRole={Gtk.AccessibleRole.PRESENTATION}
          valign={Gtk.Align.CENTER}
        />
        <Gtk.Label
          ref={(self) => (label = self)}
          visible={title.as(Boolean)}
          label={title}
          ellipsize={Pango.EllipsizeMode.END}
          xalign={0.5}
          justify={Gtk.Justification.CENTER}
          css="font-weight: bold;"
        />
      </Gtk.Box>
      {props.children}
    </Adw.PreferencesRow>
  )
}
