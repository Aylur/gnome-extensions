import Adw from "gi://Adw"
import GenericGroup from "./GenericGroup"
import PanelButtonGroup from "./PanelButtonGroup"
import DefaultPickerGroup from "./DefaultPickerGroup"
import CommandsGroup from "./CommandsGroup"
import ExternalPickersGroup from "./ExternalPickersGroup"
import { usePrefs } from "#/prefs/index"

export default function SettingsPage() {
  const { gettext: t } = usePrefs()

  return (
    <Adw.PreferencesPage
      name="settings"
      title={t("Settings")}
      iconName="org.gnome.Settings-symbolic"
    >
      <GenericGroup />
      <PanelButtonGroup />
      <ExternalPickersGroup />
      <DefaultPickerGroup />
      <CommandsGroup />
    </Adw.PreferencesPage>
  )
}
