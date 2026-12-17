import { dataPath } from "#/prefs/data"
import Gdk from "gi://Gdk"
import Gio from "gi://Gio"
import GLib from "gi://GLib"
import GObject from "gi://GObject"
import Gtk from "gi://Gtk"

export interface IconList extends Gio.ListModel {
  get_item_type(): GObject.GType<Gio.Icon>
  get_item(position: number): Gio.Icon | null
  [Symbol.iterator](): IterableIterator<Gio.Icon>
}

function getTheme() {
  return Gtk.IconTheme.get_for_display(Gdk.Display.get_default()!)
}

function toIconList(icons: Gio.Icon[]): IconList {
  const list = Gio.ListStore.new(Gio.Icon)
  for (const icon of icons) {
    list.append(icon)
  }

  return list as IconList
}

export function searchIcons(search: string): IconList {
  const names = getTheme()
    .iconNames.filter((name) => name.toLowerCase().includes(search ?? ""))
    .sort()

  return toIconList(names.map((name) => Gio.ThemedIcon.new(name)))
}

export function getPresetIcons() {
  const distroLogo = GLib.get_os_info("LOGO")

  const themedNames = getTheme().get_icon_names()

  const names = [
    ...(distroLogo ? [distroLogo] : []),
    "system-search-symbolic",
    "adwaita-symbolic",
    "folder-gnome-symbolic",
    "applications-utilities-symbolic",
    "background-app-ghost-symbolic",
    "compass-symbolic",
    "fire-symbolic",
    "leaf-symbolic",
    "penguin-alt-symbolic",
    "utilities-terminal-symbolic",
    "list-symbolic",
    "grid-symbolic",
    "grid-filled-symbolic",
    "view-app-grid-symbolic",
    "view-grid-symbolic",
    "menu-symbolic",
    "list-compact-symbolic",
    "open-menu-symbolic",
    "view-list-bullet-symbolic",
  ]

  return toIconList(
    names.map((name) =>
      themedNames.includes(name)
        ? Gio.ThemedIcon.new(name)
        : Gio.FileIcon.new(Gio.File.new_for_uri(`${dataPath()}/button-icons/${name}.svg`)),
    ),
  )
}
