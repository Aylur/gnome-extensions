import { main } from "#/prefs"
import { GtkRenderer } from "@gnim-js/gtk4"
import type Adw from "gi://Adw"
import { connectSignal, render } from "gnim"
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"

export default class GnofiExtension extends ExtensionPreferences {
  override async fillPreferencesWindow(window: Adw.PreferencesWindow) {
    const renderer = new GtkRenderer()

    const dispose = render(renderer, () => {
      connectSignal(window, "close-request", () => {
        dispose()
        return false
      })

      return main(this, renderer, window)
    })
  }
}
