import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import { getSymbolicAppIcon } from "#/prefs/utils"
import type { SearchPickerSchema } from "#/schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { bind } from "gnim"
import LayoutRows from "./LayoutRows"

interface Props extends DialogProps<void> {
  schema: SearchPickerSchema
  onChange: (schema: SearchPickerSchema) => void
}

export default function SearchPickerDetailsDialog({
  ref,
  resolve,
  schema,
  onChange,
}: Props) {
  const { gettext: t } = usePrefs()

  const appName = schema.appInfo?.get_name() ?? ""
  const appIcon = getSymbolicAppIcon(schema.appInfo)

  const set = <Key extends keyof SearchPickerSchema>(
    key: Key,
    value: SearchPickerSchema[Key],
  ) => {
    schema[key] = value
    onChange(schema)
  }

  return (
    <Adw.Dialog
      ref={ref}
      contentWidth={520}
      onClosed={() => resolve()}
      title={t("Provider Settings")}
    >
      <Adw.ToolbarView>
        <Adw.HeaderBar slot="top">
          {appIcon && (
            <Gtk.Image
              marginStart={8}
              pixelSize={20}
              gicon={appIcon}
              valign={Gtk.Align.CENTER}
            />
          )}
          <Adw.WindowTitle
            slot="title"
            title={t("Provider Settings")}
            subtitle={appName}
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
            <Adw.SwitchRow
              title={t("Copy Only")}
              subtitle={t(
                "When clipboard text is available copy without activating the item",
              )}
              active={bind(schema, "copyOnly")}
              onNotifyActive={({ active }) => set("copyOnly", active)}
            />
          </Adw.PreferencesGroup>
        </Gtk.ScrolledWindow>
      </Adw.ToolbarView>
    </Adw.Dialog>
  )
}
