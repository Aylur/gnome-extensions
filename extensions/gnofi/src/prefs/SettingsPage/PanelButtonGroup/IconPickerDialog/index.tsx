import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { createState } from "gnim"
import IconGrid from "./IconGrid"
import { getPresetIcons, searchIcons } from "./iconList"

export default function IconPickerDialog({ ref, resolve }: DialogProps<string | null>) {
  let toastoverlay: Adw.ToastOverlay

  const preset = getPresetIcons()
  const { gettext: t } = usePrefs()
  const [iconList, setIconList] = createState(preset)

  function pick(name: string) {
    toastoverlay.add_toast(new Adw.Toast({ title: t("Icon set"), timeout: 2 }))
    resolve(name)
  }

  return (
    <Adw.Dialog
      ref={ref}
      onClosed={() => resolve(null)}
      contentHeight={400}
      contentWidth={320}
    >
      <Adw.ToolbarView>
        <Adw.HeaderBar slot="top">
          <Gtk.SearchEntry
            slot="title"
            placeholderText={t("Search for named icons")}
            searchDelay={50}
            onSearchChanged={({ text }) => setIconList(text ? searchIcons(text) : preset)}
            onStopSearch={() => resolve(null)}
          />
        </Adw.HeaderBar>
        <Adw.ToastOverlay ref={(self) => (toastoverlay = self)}>
          <Gtk.ScrolledWindow hexpand>
            <IconGrid model={iconList} onActivated={(icon) => pick(icon.to_string()!)} />
          </Gtk.ScrolledWindow>
        </Adw.ToastOverlay>
      </Adw.ToolbarView>
    </Adw.Dialog>
  )
}
