import "@gnim-js/gnome-shell"
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import WindowPicker from "../WindowPicker"
import { createSettings } from "gnim/schema"
import { extensionSchema } from "org.gnome.shell.extensions.auto-always-on-top.gschema"

export default class AutoAlwaysOnTop extends Extension {
  declare private handler: number
  declare private windowPicker?: WindowPicker

  disable() {
    global.display.disconnect(this.handler)
    this.windowPicker?.stop()
    delete this.windowPicker
  }

  enable() {
    this.windowPicker = new WindowPicker()
    this.windowPicker.serve()

    const s = createSettings(this.getSettings(), extensionSchema)

    this.handler = global.display.connect("window-created", (_, w) => {
      const whiteMode = s.whitelistMode()
      const list = whiteMode ? s.whitelist() : s.blacklist()

      const found = list.some((name) => name === w.wmClass)

      if ((whiteMode && found) || (!whiteMode && !found)) {
        w.make_above()
      }
    })
  }
}
