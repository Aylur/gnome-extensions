import type Adw from "gi://Adw"
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js"
import { fillWindow } from "./src/prefs"

export default class AutoAlwaysOnTop extends ExtensionPreferences {
  async fillPreferencesWindow(window: Adw.PreferencesWindow): Promise<void> {
    fillWindow(this, window)
  }
}
