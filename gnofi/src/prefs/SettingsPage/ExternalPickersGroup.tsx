import { proxyGnomeExtensions } from "#/dbus"
import ButtonRow from "#/prefs/components/ButtonRow"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import DocsPage from "./DocsPage"

export default function ExternalPickersGroup() {
  const { uuid, settings, gettext: t, openDialog } = usePrefs()
  const { showHiddenOptions, saveLogsInMemory, setSaveLogsInMemory } = settings

  async function reload() {
    const proxy = await proxyGnomeExtensions()
    await proxy.DisableExtension(uuid)
    await proxy.EnableExtension(uuid)
  }

  return (
    <Adw.PreferencesGroup visible={showHiddenOptions} title={t("External Pickers")}>
      <Adw.SwitchRow
        title={t("Save Logs in Memory")}
        subtitle={t(
          "This makes logs persistent across opening the log page of external pickers.",
        )}
        active={saveLogsInMemory}
        onNotifyActive={({ active }) => setSaveLogsInMemory(active)}
      />
      <ButtonRow
        startIconName="open-book-symbolic"
        title={t("Open IPC Documentation")}
        onActivated={() => openDialog(DocsPage)}
      />
      <ButtonRow
        startIconName="view-refresh-symbolic"
        title={t("Reload Gnofi")}
        onActivated={() => void reload()}
      />
    </Adw.PreferencesGroup>
  )
}
