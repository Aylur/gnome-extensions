import { sendNotification } from "#/dbus"
import Fuse from "fuse.js/basic"
import Gio from "gi://Gio"
import GioUnix from "gi://GioUnix"
import GLib from "gi://GLib"
import Shell from "gi://Shell"
import { connectSignal } from "gnim"
import { type GType, register } from "gnim/gobject"
import { Picker } from "#/gnofi"

function hasCommonItem(list1: string[], list2: string[]): boolean {
  return list1.some((item) => list2.includes(item))
}

function shouldShow(app: Gio.AppInfo): app is GioUnix.DesktopAppInfo {
  const currentDesktops = GLib.getenv("XDG_CURRENT_DESKTOP")?.split(";")

  if (!(app instanceof GioUnix.DesktopAppInfo)) {
    return false
  }

  if (!app.get_id() || !app.get_name() || app.get_boolean("Hidden")) {
    return false
  }

  if (!currentDesktops) {
    return true
  }

  const notShowIn = app.get_string_list("NotShowIn") ?? []

  if (hasCommonItem(notShowIn, currentDesktops)) {
    return false
  }

  const onlyShowIn = app.get_string_list("OnlyShowIn") ?? []

  if (onlyShowIn.length > 0 && !hasCommonItem(onlyShowIn, currentDesktops)) {
    return false
  }

  return true
}

function key(app: GioUnix.DesktopAppInfo, key: string): string[] {
  switch (key) {
    case "name":
      return [app.get_name()]
    case "id":
      return [app.get_id()!]
    case "generic-name":
      return [app.get_generic_name() ?? ""]
    case "keywords":
      return app.get_keywords() ?? []
    default:
      throw Error
  }
}

@register
export class AppPicker extends Picker<GioUnix.DesktopAppInfo> {
  declare static $gtype: GType<AppPicker>

  private fuse = new Fuse<GioUnix.DesktopAppInfo>([], {
    keys: ["name", "id", "generic-name", "keywords"],
    getFn: (app, path) =>
      Array.isArray(path) ? path.flatMap((p) => key(app, p)) : key(app, path),
  })

  private appSystem = Shell.AppSystem.get_default()

  constructor({ icon = "system-search-symbolic", ...props }: Picker.ConstructorProps) {
    super({ icon, ...props })
    this.reload()

    connectSignal(this.appSystem, "installed-changed", () => {
      this.reload()
    })
  }

  private reload() {
    // the shell returns GDesktopAppInfo instances, no need to recreate them
    this.fuse.setCollection(this.appSystem.get_installed().filter(shouldShow))
  }

  override clear(): void {
    super.clear()
    this.result = []
  }

  override activate(text: string): void {
    super.activate(text)
    const item = this.fuse.search(text).at(0)
    if (!item?.item.launch([], null)) {
      sendNotification({
        summary: item?.item.get_name() ?? "nop",
      })
    }
  }

  override search(text: string): Array<GioUnix.DesktopAppInfo> {
    super.search(text)
    return (this.result = this.fuse.search(text).map((i) => i.item))
  }
}
