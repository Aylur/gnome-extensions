import { createDBusInterface, method } from "gnim/dbus"

export const NAME = "org.gnome.Shell.Extensions"
export const OBJECT_PATH = "/org/gnome/Shell/Extensions/AutoAlwaysOnTop"
export const DOMAIN = `${NAME}.AutoAlwaysOnTop`

export const WindowPicker = createDBusInterface(DOMAIN, {
  Pick: method([], [{ name: "wm-class", type: "s" }]),
})
