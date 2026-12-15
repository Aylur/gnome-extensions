import Adw from "gi://Adw"
import Gio from "gi://Gio"
import GLib from "gi://GLib"
import Gtk from "gi://Gtk"
import { computed, For } from "gnim"
import { usePrefs } from "#/prefs"
import { CANCELLED_ERROR, NAME, OBJECT_PATH, WindowPicker } from "#/WindowPicker"

export default function PreferencesPage() {
  let listEdited = -1

  const { logger, window, settings, gettext: t } = usePrefs()

  const {
    whitelistMode,
    setWhitelistMode,
    whitelist,
    setWhitelist,
    blacklist,
    setBlacklist,
  } = settings

  const list = computed(() => (whitelistMode() ? whitelist() : blacklist()))

  function setList(value: string[]) {
    if (whitelistMode.peek()) {
      setWhitelist(value)
    } else {
      setBlacklist(value)
    }
  }

  function addItem() {
    listEdited = list.peek().length
    setList([...list.peek(), ""])
  }

  function removeItem(index: number) {
    setList(list.peek().filter((_, i) => i !== index))
  }

  function setItem(name: string, index: number) {
    const items = list.peek()
    items[index] = name
    listEdited = index
    setList(items)
  }

  async function pickClass(index: number) {
    const proxy = new WindowPicker.Proxy({
      name: NAME,
      objectPath: OBJECT_PATH,
    })

    try {
      const [name] = await proxy.Pick()
      if (name) setItem(name, index)
    } catch (error) {
      if (
        error instanceof GLib.Error &&
        Gio.dbus_error_get_remote_error(error) === CANCELLED_ERROR
      ) {
        return
      }

      logger.error(error)
      window.add_toast(
        new Adw.Toast({
          title: t("Could not find window"),
          timeout: 1000,
        }),
      )
    }
  }

  return (
    <Adw.PreferencesPage>
      <Adw.PreferencesGroup
        title={whitelistMode.as((w) =>
          w ? t("Whitelisted items") : t("Blacklisted items"),
        )}
        description={whitelistMode.as((w) =>
          w
            ? t(
                'In whitelist mode no window is automatically "Always on Top", but only the ones specified in the list below.',
              )
            : t(
                'In blacklist mode every window is automatically "Always on Top", but the ones listed below are not.',
              ),
        )}
      >
        <Gtk.Box slot="header-suffix" valign={Gtk.Align.CENTER} spacing={6}>
          <Gtk.Button onClicked={addItem}>
            <Gtk.Box>
              <Gtk.Image iconName="list-add-symbolic" />
              <Gtk.Label label={t("Add item")} />
            </Gtk.Box>
          </Gtk.Button>
        </Gtk.Box>

        <Adw.SwitchRow
          title={t("Enable Whitelist Mode")}
          active={whitelistMode}
          onNotifyActive={({ active }) => setWhitelistMode(active)}
        />

        <For each={list} id={(name) => ({ name })}>
          {(name, index) => (
            <Adw.EntryRow
              showApplyButton
              title={t("Window class")}
              text={name}
              onApply={({ text }) => setItem(text, index.peek())}
              onEntryActivated={({ text }) => setItem(text, index.peek())}
              ref={(self) => index.peek() === listEdited && self.grab_focus()}
            >
              <Gtk.Button
                slot="prefix"
                class="flat"
                valign={Gtk.Align.CENTER}
                iconName="find-location-symbolic"
                onClicked={() => pickClass(index.peek())}
              />
              <Gtk.Button
                slot="suffix"
                class="flat destructive-action"
                valign={Gtk.Align.CENTER}
                iconName="user-trash-symbolic"
                onClicked={() => removeItem(index.peek())}
              />
            </Adw.EntryRow>
          )}
        </For>
      </Adw.PreferencesGroup>
    </Adw.PreferencesPage>
  )
}
