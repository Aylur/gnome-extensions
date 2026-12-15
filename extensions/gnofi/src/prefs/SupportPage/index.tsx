import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import DonatorsGroup from "./DonatorsGroup"
import SupportGroup from "./SupportGroup"

export default function SupportPage() {
  const { gettext: t } = usePrefs()

  return (
    <Adw.PreferencesPage
      name="support"
      title={t("Support")}
      iconName="emote-love-symbolic"
    >
      <SupportGroup />
      <DonatorsGroup />
      <Adw.PreferencesGroup>
        <Gtk.Label
          vexpand
          valign={Gtk.Align.END}
          class="dimmed"
          wrap
          label={t(
            "If you have donated and I haven't yet added you to this list, contact me.",
          )}
        />
      </Adw.PreferencesGroup>
    </Adw.PreferencesPage>
  )
}
