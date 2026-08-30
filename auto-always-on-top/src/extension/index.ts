import "@gnim-js/gnome-shell"
import type Clutter from "gi://Clutter"
import Gio from "gi://Gio"
import Meta from "gi://Meta"
import { createSettings } from "gnim/schema"
import { extensionSchema } from "org.gnome.shell.extensions.auto-always-on-top.gschema"
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import * as LookginGlass from "resource:///org/gnome/shell/ui/lookingGlass.js"
import * as Main from "resource:///org/gnome/shell/ui/main.js"
import { DOMAIN, OBJECT_PATH, WindowPicker } from "../WindowPicker"

class WindowNotFound extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = `${DOMAIN}.Error.WindowNotFound`
  }
}

function pickWindow(): Promise<[string]> {
  const lookingGlass = Main.createLookingGlass()
  const inspector = new LookginGlass.Inspector(lookingGlass)

  inspector.connect("closed", () => {
    lookingGlass.close()
  })

  return new Promise((resolve, reject) => {
    inspector.connect("target", (_, target: Clutter.Actor) => {
      // Remove the red border effect when the window is picked.
      for (const effect of target.get_effects()) {
        if (effect.toString().includes("lookingGlass_RedBorderEffect")) {
          target.remove_effect(effect)
        }
      }

      let actor: Clutter.Actor | null = target

      // If the picked actor is not a Meta.WindowActor, which happens
      // often since it's usually a Meta.SurfaceActor, try to find its
      // parent which is a Meta.WindowActor.
      for (let i = 0; i < 2; i++) {
        if (actor == null || actor instanceof Meta.WindowActor) {
          break
        }
        actor = actor.get_parent()
      }

      if (!(actor instanceof Meta.WindowActor)) {
        return reject(new WindowNotFound("Could not find Meta.WindowActor"))
      }

      const wmClass = actor.get_meta_window()?.get_wm_class_instance()

      if (wmClass) {
        return resolve([wmClass])
      } else {
        return reject(new WindowNotFound("WM_CLASS of Meta.WindowActor is NULL"))
      }
    })
  })
}

export default class extends Extension {
  declare private handler: number
  declare private windowPicker?: InstanceType<typeof WindowPicker.Service>

  disable() {
    global.display.disconnect(this.handler)
    this.windowPicker?.unexport()
    delete this.windowPicker
  }

  enable() {
    const s = createSettings(this.getSettings(), extensionSchema)

    this.handler = global.display.connect("window-created", (_, w) => {
      const whiteMode = s.whitelistMode()
      const list = whiteMode ? s.whitelist() : s.blacklist()

      const found = list.some((name) => name === w.wmClass)

      if ((whiteMode && found) || (!whiteMode && !found)) {
        w.make_above()
      }
    })

    this.windowPicker = new WindowPicker.Service(() => ({ Pick: pickWindow }))
    this.windowPicker.export(Gio.DBus.session, OBJECT_PATH)
  }
}
