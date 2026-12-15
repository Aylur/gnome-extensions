import { render } from "@gnim-js/gtk4"
import Adw from "gi://Adw"
import { createContext, getContext } from "gnim"
import { createDomain, type GettextDomain } from "gnim/intl"
import { createSettings, type CreateSettings } from "gnim/schema"
import { extensionSchema } from "#/org.gnome.shell.extensions.auto-always-on-top.gschema"
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"
import PreferencesPage from "./PreferencesPage"
import type { Console } from "console"

interface PrefsContext {
  gettext: GettextDomain
  settings: CreateSettings<typeof extensionSchema>
  window: Adw.PreferencesWindow
  logger: Console
}

const PrefsContext = createContext<PrefsContext | null>(null)

export function usePrefs() {
  const ctx = getContext(PrefsContext)
  if (!ctx) throw Error("missing PrefsContext")
  return ctx
}

export default class extends ExtensionPreferences {
  async fillPreferencesWindow(window: Adw.PreferencesWindow): Promise<void> {
    const settings = createSettings(this.getSettings(), extensionSchema)
    const gettext = createDomain(this)
    const logger = this.getLogger()

    const dispose = render(() => {
      return (
        <PrefsContext value={{ settings, gettext, window, logger }}>
          <Adw.PreferencesWindow
            construct={window}
            onCloseRequest={() => (dispose(), false)}
          >
            <PreferencesPage />
          </Adw.PreferencesWindow>
        </PrefsContext>
      )
    })
  }
}
