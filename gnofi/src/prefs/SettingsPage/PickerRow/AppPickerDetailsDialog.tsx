import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import type { AppPickerSchema } from "#/schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { Portal } from "gnim"
import LayoutRows from "./LayoutRows"

interface Props extends DialogProps<void> {
  schema: AppPickerSchema
  onChange: (schema: AppPickerSchema) => void
}

export default function AppPickerDetailsDialog({
  ref,
  resolve,
  schema,
  onChange,
}: Props) {
  const { gettext: t } = usePrefs()

  return (
    <Portal>
      <Adw.Dialog
        contentWidth={520}
        title={t("App Picker Settings")}
        ref={ref}
        onClosed={() => resolve()}
      >
        <Adw.ToolbarView>
          <Adw.HeaderBar slot="top">
            <Gtk.Image
              marginStart={8}
              pixelSize={20}
              iconName="system-search-symbolic"
              valign={Gtk.Align.CENTER}
            />
            <Adw.WindowTitle
              slot="title"
              title={t("Builtin Picker Settings")}
              subtitle={t("App Picker")}
            />
          </Adw.HeaderBar>
          <Gtk.ScrolledWindow propagateNaturalWidth propagateNaturalHeight>
            <Adw.PreferencesGroup
              marginTop={3}
              marginEnd={12}
              marginStart={12}
              marginBottom={12}
            >
              <LayoutRows schema={schema} onChange={onChange} />
            </Adw.PreferencesGroup>
          </Gtk.ScrolledWindow>
        </Adw.ToolbarView>
      </Adw.Dialog>
    </Portal>
  )
}
