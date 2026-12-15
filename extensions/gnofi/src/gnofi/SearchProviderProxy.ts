import GdkPixbuf from "gi://GdkPixbuf?version=2.0"
import Gio from "gi://Gio?version=2.0"
import GioUnix from "gi://GioUnix?version=2.0"
import GLib from "gi://GLib?version=2.0"
import GObject from "gi://GObject?version=2.0"
import { createInterfaceInfo, createProxyClass, method } from "gnim/dbus"

type ItemVariant = {
  "id": GLib.Variant<"s">
  "name": GLib.Variant<"s">
  "description"?: GLib.Variant<"s">
  "icon"?: GLib.Variant
  "gicon"?: GLib.Variant<"s">
  "icon-data"?: GLib.Variant<"(iiibiiay)">
  "clipboardText"?: GLib.Variant<"s">
}

export namespace SearchProvider {
  export type Item = SearchItem

  export type Props = {
    busName: string
    objectPath: string
    desktopId: string
  }
}

export class SearchItem {
  private proxy: SearchProvider

  readonly id: string
  readonly name: string
  readonly clipboardText?: string
  readonly description?: string
  readonly gicon?: Gio.Icon | null

  constructor(proxy: SearchProvider, variant: ItemVariant) {
    this.proxy = proxy
    this.id = variant["id"].unpack()
    this.name = variant["name"].unpack()
    this.description = variant["description"]?.unpack()
    this.clipboardText = variant["clipboardText"]?.unpack()

    if (variant["icon"]) {
      this.gicon = Gio.Icon.deserialize(variant["icon"])
    } else if (variant["gicon"]) {
      this.gicon = Gio.Icon.new_for_string(variant["gicon"].unpack())
    } else if (variant["icon-data"]) {
      const [w, h, rs, alpha, bps, , data] = variant["icon-data"].deepUnpack()
      this.gicon = GdkPixbuf.Pixbuf.new_from_bytes(
        data,
        GdkPixbuf.Colorspace.RGB,
        alpha,
        bps,
        w,
        h,
        rs,
      )
    }
  }

  async activate(text?: string) {
    return await this.proxy.activate(this, text)
  }
}

const SearchProvider2Inteface = createInterfaceInfo("org.gnome.Shell.SearchProvider2", {
  GetInitialResultSet: method(["as"], ["as"]),
  GetSubsearchResultSet: method(["as", "as"], ["as"]),
  GetResultMetas: method(["as"], ["aa{sv}"]),
  ActivateResult: method("s", "as", "u"),
  LaunchSearch: method("as", "u"),
})

export class SearchProvider extends createProxyClass(SearchProvider2Inteface) {
  #name: string
  appInfo: GioUnix.DesktopAppInfo | null

  static {
    GObject.registerClass(this)
  }

  constructor(props: SearchProvider.Props) {
    super({
      name: props.busName,
      objectPath: props.objectPath,
    })

    this.#name = props.busName
    this.appInfo = GioUnix.DesktopAppInfo.new(props.desktopId)
    this.initAsync().catch(console.error)
  }

  async search(
    text: string,
    limit: number,
  ): Promise<[surplus: number, results: Array<SearchItem>]> {
    try {
      // TODO: make use of GetSubsearchResultSet
      const [ids] = await this.GetInitialResultSet([text])
      const [metas] = await this.GetResultMetas(ids.slice(0, limit))
      const items = metas.map((dict) => new SearchItem(this, dict as ItemVariant))
      return [Math.max(ids.length - limit, 0), await Promise.all(items)]
    } catch (error) {
      console.error(this.#name, error)
      return [0, []]
    }
  }

  async launch(text: string) {
    try {
      await this.LaunchSearch([text], Date.now() / 1000)
    } catch (error) {
      console.error(this.#name, error)
    }
  }

  async activate(item: SearchItem, text?: string) {
    try {
      await this.ActivateResult(item.id, text ? [text] : [], Date.now() / 1000)
    } catch (error) {
      console.error(this.#name, error)
    }
  }
}

export function findProviders() {
  return GLib.get_system_data_dirs().flatMap((path) => {
    const dirpath = GLib.build_filenamev([path, "gnome-shell", "search-providers"])

    if (!GLib.file_test(dirpath, GLib.FileTest.IS_DIR)) {
      return []
    }

    const dir = Gio.File.new_for_path(dirpath)

    const enumerator = dir.enumerate_children(
      "standard::name,standard::type",
      Gio.FileQueryInfoFlags.NONE,
      null,
    )

    const providers = new Set<string>()

    return [...enumerator].flatMap((info) => {
      const file = enumerator.get_child(info)
      const keyfile = GLib.KeyFile.new()
      const path = file.get_path()
      if (!path) return []

      keyfile.load_from_file(path, GLib.KeyFileFlags.NONE)
      const group = "Shell Search Provider"

      try {
        const version = keyfile.get_string(group, "Version")
        const desktopId = keyfile.get_string(group, "DesktopId")
        const busName = keyfile.get_string(group, "BusName")
        const objectPath = keyfile.get_string(group, "ObjectPath")

        // do I have to check the combination of this three?
        // is it even possible for an app to expose multiple providers?
        const key = desktopId + busName + objectPath

        if (version !== "2") {
          console.warn(
            "Ignoring non version 2 SearchProvider",
            desktopId,
            busName,
            objectPath,
          )
          return []
        }

        if (providers.has(key)) {
          return []
        } else {
          providers.add(key)
        }

        return {
          busName,
          objectPath,
          desktopId,
        }
      } catch (error) {
        console.error(error)
        return []
      }
    })
  })
}
