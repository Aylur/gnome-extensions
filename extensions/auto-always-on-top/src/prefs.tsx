import { GtkRenderer } from "@gnim-js/gtk4"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import GLib from "gi://GLib"
import Gtk from "gi://Gtk"
import { computed, For, render } from "gnim"
import { createSettings } from "gnim/schema"
import type { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"
import { createExtensionSettings } from "./org.gnome.shell.extensions.auto-always-on-top.gschema"
import { CANCELLED_ERROR, NOT_FOUND_ERROR, WindowPicker } from "./WindowPicker"

type Props = {
  prefs: ExtensionPreferences
  window: Adw.PreferencesWindow
}

function PreferencesPage({ prefs, window }: Props) {
  let listEdited = -1

  const windowPicker = new WindowPicker()
  const logger = prefs.getLogger()
  const t = prefs.gettext.bind(prefs)

  const {
    whitelistMode,
    setWhitelistMode,
    whitelist,
    setWhitelist,
    blacklist,
    setBlacklist,
  } = createSettings(prefs.getSettings(), createExtensionSettings())

  const list = computed(() => (whitelistMode() ? whitelist() : blacklist()))

  function setList(value: string[]) {
    if (whitelistMode.peek()) {
      setWhitelist(value)
    } else {
      setBlacklist(value)
    }
  }

  function addItem() {
    listEdited = list().length
    setList([...list(), ""])
  }

  function removeItem(index: number) {
    setList(list().filter((_, i) => i !== index))
  }

  function setItem(name: string, index: number) {
    const items = list()
    items[index] = name
    listEdited = index
    setList(items)
  }

  function toast(title: string) {
    window.add_toast(new Adw.Toast({ title, timeout: 1000 }))
  }

  async function pickClass(index: number) {
    try {
      const [name] = await windowPicker.pick()
      if (name) setItem(name, index)
    } catch (error) {
      if (error instanceof GLib.Error) {
        const name = Gio.dbus_error_get_remote_error(error)
        if (name === CANCELLED_ERROR) return
        if (name === NOT_FOUND_ERROR) {
          toast(t("Could not find window"))
        }
      } else {
        toast(t("Something went wrong, could not pick window"))
        logger.error(error)
      }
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

export function fillWindow(prefs: ExtensionPreferences, window: Adw.PreferencesWindow) {
  const renderer = new GtkRenderer()

  const dispose = render(
    renderer,
    () => <PreferencesPage prefs={prefs} window={window} />,
    window,
  )

  window.connect("close-request", () => {
    dispose()
    return false
  })
}
