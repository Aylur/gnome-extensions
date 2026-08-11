import { createExtensionSettings } from "#schema"
import { render } from "@gnim-js/gtk4"
import type { Console } from "console"
import Adw from "gi://Adw"
import Gdk from "gi://Gdk"
import type GObject from "gi://GObject"
import Gtk from "gi://Gtk"
import { createContext } from "gnim"
import { createDomain, type GettextDomain } from "gnim/intl"
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"
import {
  GnofiExtension,
  gnofiProxyProps,
  proxyGnomeExtensions,
  sendNotification,
} from "../dbus"
import AboutPage from "./AboutPage"
import { dataPath, gnofiLogoPath } from "./data"
import { createDialogHost, type DialogComponent } from "./dialog"
import SettingsPage from "./SettingsPage"
import SupportPage from "./SupportPage"

interface PrefsContext {
  logger: Console
  gettext: GettextDomain
  settings: ReturnType<typeof createExtensionSettings>
  window: Adw.PreferencesWindow
  toast(toast: string | Adw.Toast | Partial<GObject.ConstructorProps<Adw.Toast>>): void
  uuid: string
  openDialog<T>(Dialog: DialogComponent<T>): Promise<T>
}

const PrefsContext = createContext<PrefsContext | null>(null)

export function usePrefs() {
  const ctx = PrefsContext.use()
  if (!ctx) throw Error("missing PrefsContext")
  return ctx
}

async function sendInitialNotification(ctx: PrefsContext) {
  const { gettext: t, uuid, logger, settings } = ctx

  if (settings.initialNotification() && !settings.showHiddenOptions()) {
    if (!import.meta.DEVEL) {
      settings.setInitialNotification(false)
    }

    try {
      const proxy = await proxyGnomeExtensions()
      const [info] = await proxy.GetExtensionInfo(uuid)
      const enabled = info["enabled"]?.unpack()

      if (typeof enabled === "boolean" && enabled) {
        const proxy = new GnofiExtension.Proxy(gnofiProxyProps)
        await proxy.SendTipMessage()
      } else {
        await sendNotification({
          imagePath: gnofiLogoPath,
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

export default class extends ExtensionPreferences {
  // @ts-expect-error typed as async but Gnome46 is non async
  fillPreferencesWindow(window: Adw.PreferencesWindow) {
    if (import.meta.DEVEL) window.add_css_class("devel")

    const iconTheme = Gtk.IconTheme.get_for_display(Gdk.Display.get_default()!)
    const iconPath = dataPath.replace("file://", "") + "/icons"
    if (!iconTheme.get_search_path()!.includes(iconPath)) {
      iconTheme.add_search_path(iconPath)
    }

    const { DialogHost, openDialog } = createDialogHost(window)

    const ctx: PrefsContext = {
      logger: this.getLogger(),
      gettext: createDomain(this),
      settings: createExtensionSettings(this.getSettings()),
      window,
      uuid: this.uuid,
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

    const dispose = render(() => (
      <PrefsContext value={ctx}>
        <Adw.PreferencesWindow
          construct={window}
          visiblePageName={ctx.settings.preferencesPage}
          onCloseRequest={() => (dispose(), false)}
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
    ))
  }
}
