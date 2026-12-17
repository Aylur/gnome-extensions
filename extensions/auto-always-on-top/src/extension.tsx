import "@gnim-js/gnome-shell"
import type Clutter from "gi://Clutter"
import Gio from "gi://Gio"
import Meta from "gi://Meta"
import { createSettings } from "gnim/schema"
import type { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import * as LookginGlass from "resource:///org/gnome/shell/ui/lookingGlass.js"
import * as Main from "resource:///org/gnome/shell/ui/main.js"
import { createExtensionSettings } from "./org.gnome.shell.extensions.auto-always-on-top.gschema"
import {
  CANCELLED_ERROR,
  NOT_FOUND_ERROR,
  OBJECT_PATH,
  WindowPicker,
} from "./WindowPicker"

class WindowNotFound extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = NOT_FOUND_ERROR
  }
}

class PickCancelled extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = CANCELLED_ERROR
  }
}

function Pick(cancellable: Gio.Cancellable): Promise<[string]> {
  const lookingGlass = Main.createLookingGlass()
  const inspector = new LookginGlass.Inspector(lookingGlass)
  const handler = cancellable.connect(() => inspector._close())

  return new Promise((resolve, reject) => {
    inspector.connect("closed", () => {
      cancellable.disconnect(handler)
      lookingGlass.close()
      reject(new PickCancelled("Window picking was cancelled"))
    })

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

      const wmClass = actor.get_meta_window()?.get_wm_class()

      if (wmClass) {
        return resolve([wmClass])
      } else {
        return reject(new WindowNotFound("WM_CLASS of Meta.WindowActor is NULL"))
      }
    })
  })
}

export function main(extension: Extension) {
  const cancellable = Gio.Cancellable.new()
  const settings = createSettings(extension.getSettings(), createExtensionSettings())
  const windowPicker = new WindowPicker.Service(() => ({
    Pick: () => Pick(cancellable),
  }))

  windowPicker.export(Gio.DBus.session, OBJECT_PATH)

  const handler = global.display.connect("window-created", (_, w) => {
    if (w.windowType !== Meta.WindowType.NORMAL) {
      return
    }

    const whiteMode = settings.whitelistMode()
    const list = whiteMode ? settings.whitelist() : settings.blacklist()

    const found = list.some((name) => name === w.wmClass)

    if ((whiteMode && found) || (!whiteMode && !found)) {
      w.make_above()
    }
  })

  return function disable() {
    global.display.disconnect(handler)
    cancellable.cancel()
    windowPicker.unexport()
  }
}
