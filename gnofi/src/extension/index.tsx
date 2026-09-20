import {
  GnofiExtension,
  GnofiLogger,
  sendNotification,
  useExportServiceObjects,
  useGnofiBusName,
} from "#dbus"
import { createExtensionSettings } from "#schema"
import { render } from "@gnim-js/gnome-shell"
import type { Console } from "console"
import Clutter from "gi://Clutter"
import GLib from "gi://GLib"
import { createContext, getContext } from "gnim"
import type { GettextDomain } from "gnim/intl"
import { createDomain } from "gnim/intl"
import { Gnofi } from "gnofi"
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import GnofiPanelButton from "./GnofiPanelButton"
import GnofiWindow from "./GnofiWindow"
import Injections from "./injections"

type ExtensionSettings = ReturnType<typeof createExtensionSettings>
type GnofiLogger = ReturnType<typeof createGnofiLogger>

function createGnofiLogger({ saveLogsInMemory }: ExtensionSettings) {
  type Log = [log: string, level: GLib.LogLevelFlags, timestamp: number]
  const logs = new Map<string, Log[]>()

  return new GnofiLogger.Service(({ Cleared, Log }) => ({
    Clear(key) {
      logs.delete(key)
      Cleared(key)
    },
    GetLogs(key) {
      return [logs.get(key) ?? []]
    },
    log(key: string, log: string, level: GLib.LogLevelFlags) {
      const now = GLib.DateTime.new_now_local()!.to_unix()

      if (saveLogsInMemory()) {
        const arr = logs.get(key) ?? []
        arr.push([log, level, now])
        if (!logs.has(key)) logs.set(key, arr)
      }

      Log(key, log, level, now)
    },
  }))
}

interface ExtensionContext {
  logger: Console
  gettext: GettextDomain
  extension: Extension
  settings: ExtensionSettings
  gnofi: Gnofi
  gnofiLogger: GnofiLogger
  onDisable(fn: () => void): () => void
}

const ExtensionContext = createContext<ExtensionContext | null>(null)

export function useExtension() {
  const ctx = getContext(ExtensionContext)
  if (!ctx) throw Error("missing ExtensionContext")
  return ctx
}

export default class extends Extension {
  private onDisable: Set<() => void> | null = null
  private dispose: (() => void) | null = null
  private openAboutPage: (() => void) | null = null

  override enable(): void {
    this.dispose = render(() => {
      const logger = this.getLogger()
      const t = createDomain(this)
      const settings = createExtensionSettings(this.getSettings())
      const gnofi = new Gnofi({ keys: Clutter })
      const gnofiLogger = createGnofiLogger(settings)

      const onDisable = (this.onDisable = new Set())

      this.openAboutPage = () => {
        settings.setPreferencesPage("about")
        this.openPreferences()
      }

      const gnofiService = new GnofiExtension.Service(() => ({
        Open(text) {
          gnofi.open(text)
        },
        SendTipMessage: () => {
          sendNotification({
            imagePath: GLib.build_filenamev([this.path, "gnofi.svg"]),
            summary: t("Tip"),
            body: t(
              'If you want to take advantage of Gnofi\'s extensible features and improve your workflow even more, try clicking the version number in the "About" page.',
            ),
            actions: [[t("Open About Page"), () => this.openAboutPage?.()]],
          })
        },
      }))

      const ctx: ExtensionContext = {
        logger,
        gettext: t,
        extension: this,
        settings,
        gnofi,
        gnofiLogger,
        onDisable(fn) {
          onDisable.add(fn)
          return () => onDisable.delete(fn)
        },
      }

      useGnofiBusName(() => logger.error(Error(t("Failed to own Gnofi DBus Name"))))
      useExportServiceObjects([gnofiLogger, gnofiService])

      return (
        <ExtensionContext value={ctx}>
          <Injections />
          <GnofiPanelButton />
          <GnofiWindow />
        </ExtensionContext>
      )
    })
  }

  override disable(): void {
    for (const disable of this.onDisable!) {
      disable()
    }

    this.dispose?.()
    this.dispose = null
    this.openAboutPage = null
  }
}
