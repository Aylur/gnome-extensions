import Adw from "gi://Adw"
import HotkeyRow from "./HotkeyRow"
import { usePrefs } from "#/prefs/index"
import Gtk from "gi://Gtk"

export default function GenericGroup() {
  const { settings, gettext: t } = usePrefs()

  return (
    <Adw.PreferencesGroup title={t("Generic Settings")}>
      <HotkeyRow
        title={t("Hotkey")}
        subtitle={t("Hotkey that opens the picker window")}
        hotkey={settings.windowHotkey}
        onChange={settings.setWindowHotkey}
      />
      <Adw.SpinRow
        title={t("Margin Top")}
        subtitle={t("The distance between the top of the screen and the picker window")}
        value={settings.windowMarginTop}
        onNotifyValue={({ value }) => settings.setWindowMarginTop(Math.floor(value))}
      >
        <Gtk.Adjustment lower={0} upper={1000} stepIncrement={5} pageIncrement={50} />
      </Adw.SpinRow>
      <Adw.SpinRow
        title={t("Width")}
        subtitle={t("The width of the picker window")}
        value={settings.windowWidth}
        onNotifyValue={({ value }) => settings.setWindowWidth(Math.floor(value))}
      >
        <Gtk.Adjustment lower={200} upper={1500} stepIncrement={5} pageIncrement={50} />
      </Adw.SpinRow>
      <Adw.SwitchRow
        visible={settings.showHiddenOptions}
        title={t("Visible Command")}
        subtitle={t("Whether the command is visible in the text entry")}
        active={settings.visibleCommand}
        onNotifyActive={({ active }) => settings.setVisibleCommand(active)}
      />
      <Adw.SwitchRow
        visible={settings.showHiddenOptions}
        title={t("Focusable Entry")}
        subtitle={t("Whether the search entry can be focused via keyboard navigation")}
        active={settings.focusableEntry}
        onNotifyActive={({ active }) => settings.setFocusableEntry(active)}
      />
      <Adw.SwitchRow
        visible={settings.showHiddenOptions}
        title={t("Close Overview")}
        subtitle={t("Whether to also close the overview when closing the picker")}
        active={settings.closeOverview}
        onNotifyActive={({ active }) => settings.setCloseOverview(active)}
      />
      <Adw.SwitchRow
        visible={settings.showHiddenOptions}
        title={t("Replace Overview Search")}
        subtitle={t("Hide the overview search entry and use Gnofi instead")}
        active={settings.replaceOverviewSearch}
        onNotifyActive={({ active }) => settings.setReplaceOverviewSearch(active)}
      />
      <Adw.SwitchRow
        visible={settings.showHiddenOptions}
        title={t("Open on Startup")}
        subtitle={t("Open the picker immediately after logging in")}
        active={settings.openAtStartup}
        onNotifyActive={({ active }) => settings.setOpenAtStartup(active)}
      />
      <Adw.SpinRow
        visible={settings.showHiddenOptions}
        title={t("Search Delay")}
        subtitle={t("Debounce delay of the default search picker")}
        value={settings.searchDelay}
        onNotifyValue={({ value }) => settings.setSearchDelay(Math.floor(value))}
      >
        <Gtk.Adjustment lower={0} upper={1000} stepIncrement={5} pageIncrement={50} />
      </Adw.SpinRow>
      <Adw.EntryRow
        visible={settings.showHiddenOptions}
        title={t("Command Leader")}
        text={settings.commandLeader}
        onEntryActivated={({ text }) => settings.setCommandLeader(text || ":")}
      />
    </Adw.PreferencesGroup>
  )
}
