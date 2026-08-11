import Gio from "gi://Gio"
import GLib from "gi://GLib"

export const dataPath = GLib.path_get_dirname(import.meta.url)

function fileIcon(name: string) {
  return Gio.FileIcon.new(Gio.File.new_for_uri(dataPath + "/" + name))
}

export const enterKeyboardShortcutIcon = fileIcon("enter-keyboard-shortcut.svg")
export const paypalIcon = fileIcon("paypal.png")
export const kofiIcon = fileIcon("kofi.png")
export const gnofiIcon = fileIcon("gnofi.svg")

export const gnofiLogoPath = `${dataPath}/gnofi.svg`
export const ipcDocPath = `${dataPath.replace("file://", "")}/ipc-doc.json`

import gpl3 from "../../../LICENSE.txt"
export { gpl3 }
