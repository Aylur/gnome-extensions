import { createExtensionSettings } from "#/schema"
import { GtkRenderer } from "@gnim-js/gtk4"
import type { Console } from "console"
import Adw from "gi://Adw"
import Gdk from "gi://Gdk"
import GLib from "gi://GLib"
import type GObject from "gi://GObject"
import Gtk from "gi://Gtk"
import Soup from "gi://Soup"
import { createContext, getContext } from "gnim"
import { createDomain, type GettextDomain } from "gnim/intl"
import type { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"
import {
  GNOFI_OBJECT_PATH,
  GnofiExtension,
  GNOME_DOMAIN,
  proxyGnomeExtensions,
  sendNotification,
} from "../dbus"
import AboutPage from "./AboutPage"
import { dataPath } from "./data"
import { createDialogHost, type DialogComponent } from "./dialog"
import SettingsPage from "./SettingsPage"
import SupportPage from "./SupportPage"

interface PrefsContext {
  renderer: GtkRenderer
  prefs: ExtensionPreferences
  logger: Console
  gettext: GettextDomain
  settings: ReturnType<typeof createExtensionSettings>
  window: Adw.PreferencesWindow
  toast(toast: string | Adw.Toast | Partial<GObject.ConstructorProps<Adw.Toast>>): void
  uuid: string
  soup: Soup.Session
  openDialog<T>(Dialog: DialogComponent<T>): Promise<T | null>
}

const PrefsContext = createContext<PrefsContext | null>(null)

export function usePrefs() {
  const ctx = getContext(PrefsContext)
  if (!ctx) throw Error("missing PrefsContext")
  return ctx
}

async function sendInitialNotification(ctx: PrefsContext) {
  const { gettext: t, uuid, logger, settings, prefs } = ctx

  if (settings.initialNotification() && !settings.showHiddenOptions()) {
    if (!import.meta.DEVEL) {
      settings.setInitialNotification(false)
    }

    try {
      const proxy = await proxyGnomeExtensions()
      const [info] = await proxy.GetExtensionInfo(uuid)
      const enabled = info["enabled"]?.unpack()

      if (typeof enabled === "boolean" && enabled) {
        const proxy = new GnofiExtension.Proxy({
          name: GNOME_DOMAIN,
          objectPath: GNOFI_OBJECT_PATH,
        })
        await proxy.SendTipMessage()
      } else {
        await sendNotification({
          imagePath: GLib.build_filenamev([prefs.path, "gnofi.svg"]),
          summary: t("Tip"),
          body: t(
            'If you want to take advantage of Gnofi\'s extensible features and improve your workflow even more, try clicking the version number in the "About" page.',
          ),
        })
      }
    } catch (error) {
      logger.error(error)
    }
  }
}

export function main(
  prefs: ExtensionPreferences,
  renderer: GtkRenderer,
  window: Adw.PreferencesWindow,
) {
  const { DialogHost, openDialog } = createDialogHost(window)

  const iconTheme = Gtk.IconTheme.get_for_display(Gdk.Display.get_default()!)
  const iconPath = dataPath().replace("file://", "") + "/icons"
  if (!iconTheme.get_search_path()!.includes(iconPath)) {
    iconTheme.add_search_path(iconPath)
  }

  const ctx: PrefsContext = {
    renderer,
    prefs,
    logger: prefs.getLogger(),
    gettext: createDomain(prefs),
    settings: createExtensionSettings(prefs.getSettings()),
    window,
    uuid: prefs.uuid,
    soup: new Soup.Session({ userAgent: "gnome-shell" }),
    openDialog,
    toast(toast) {
      window.add_toast(
        typeof toast === "string"
          ? new Adw.Toast({ title: toast, timeout: 2 })
          : toast instanceof Adw.Toast
            ? toast
            : new Adw.Toast(toast),
      )
    },
  }

  sendInitialNotification(ctx)

  return (
    <PrefsContext value={ctx}>
      <Adw.PreferencesWindow
        construct={window}
        visiblePageName={ctx.settings.preferencesPage}
        onNotifyVisiblePageName={({ visiblePageName }) =>
          visiblePageName && ctx.settings.setPreferencesPage(visiblePageName)
        }
      >
        <AboutPage />
        <SupportPage />
        <SettingsPage />
      </Adw.PreferencesWindow>
      <DialogHost />
    </PrefsContext>
  )
}
