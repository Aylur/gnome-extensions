import Gtk from "gi://Gtk"
import Adw from "gi://Adw"
import { usePrefs } from "#/prefs/index"
import type { GnimNode } from "gnim"
import { style } from "@gnim-js/gtk4"

export default function Container(props: { children: GnimNode; type: string }) {
  const { gettext: t } = usePrefs()
  const [type, ...rest] = props.type.split(" ")

  let icon: string
  let title: string
  let color: string

  switch (type) {
    case "[!NOTE]":
      icon = "info-outline-symbolic"
      color = ""
      title = t("Note")
      break
    case "[!INFO]":
      icon = "info-outline-symbolic"
      color = ""
      title = t("Info")
      break
    case "[!TIP]":
      icon = "dialog-information-symbolic"
      color = "alpha(var(--accent-blue), 0.2)"
      title = t("Tip")
      break
    case "[!IMPORTANT]":
      icon = "exclamation-mark-symbolic"
      color = "alpha(var(--accent-purple), 0.2)"
      title = t("Important")
      break
    case "[!WARNING]":
      icon = "warning-outline-symbolic"
      color = "alpha(var(--warning-bg-color), 0.2)"
      title = t("Warning")
      break
    case "[!CAUTION]":
      icon = "caution-outline-symbolic"
      color = "alpha(var(--destructive-bg-color), 0.2)"
      title = t("Caution")
      break
    default:
      throw Error(`unknown type ${props.type}`)
  }

  if (rest.length > 0) {
    title = rest.join(" ")
  }

  const binStyle = style({ ...(color && { "background-color": color }) })

  return (
    <Adw.Bin cssClasses={[binStyle, "card"]}>
      <Gtk.Box
        marginBottom={12}
        marginTop={12}
        marginEnd={12}
        marginStart={12}
        orientation={Gtk.Orientation.VERTICAL}
      >
        <Gtk.Box spacing={6} marginBottom={6}>
          {icon && <Gtk.Image iconName={icon} pixelSize={16} />}
          <Gtk.Label class="title-4" label={title} />
        </Gtk.Box>
        {props.children}
      </Gtk.Box>
    </Adw.Bin>
  )
}
