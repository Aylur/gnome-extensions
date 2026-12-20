import GLib from "gi://GLib?version=2.0"
import { call, createInterfaceInfo, exportObject, method } from "gnim/dbus"

const DOMAIN = `org.gnome.Shell.Extensions.AutoAlwaysOnTop`

export const NOT_FOUND_ERROR = `${DOMAIN}.Error.WindowNotFound`
export const CANCELLED_ERROR = `${DOMAIN}.Error.Cancelled`

export class WindowPicker {
  readonly #interface = createInterfaceInfo(
    "org.gnome.Shell.Extensions.AutoAlwaysOnTop",
    { Pick: method([], [{ name: "wm-class", type: "s" }]) },
  )

  readonly #options = Object.freeze({
    name: "org.gnome.Shell",
    objectPath: "/org/gnome/Shell/Extensions/AutoAlwaysOnTop",
  })

  async pick() {
    return call(this.#interface, "Pick", [], {
      ...this.#options,
      timeout: GLib.MAXINT32,
    })
  }

  exportService(pickImplementation: () => Promise<[string]>) {
    return exportObject(this.#interface, () => ({ Pick: pickImplementation }))
  }
}
