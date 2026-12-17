import Gio from "gi://Gio"
import GioUnix from "gi://GioUnix"
import GLib from "gi://GLib"
import GObject from "gi://GObject"
import { computed } from "gnim"
import { property, register } from "gnim/gobject"
import { createSettings } from "gnim/schema"
import { createExtensionSchema } from "./org.gnome.shell.extensions.gnofi.gschema"

type Dict<T = unknown> = Record<string, T>

export const LabelLayout = Object.freeze({
  BOTH: 0,
  NAME: 1,
  DESCRIPTION: 2,
  BOTH_INLINE: 3,
  NONE: 4,
})

export type LabelLayout = (typeof LabelLayout)[keyof typeof LabelLayout]

@register
export abstract class PickerSchema extends GObject.Object {
  declare readonly id: string
  declare readonly name: string

  constructor({ id, name, ...rest }: Dict) {
    super()
    this.id = typeof id === "string" && id !== "" ? id : GLib.uuid_string_random()
    this.name = typeof name === "string" ? name : ""
    this.sync(rest)
  }

  sync(_dict: Dict) {}

  toVariant(): Dict<GLib.Variant> {
    return {
      id: new GLib.Variant("s", this.id),
      name: new GLib.Variant("s", this.name),
    }
  }
}

@register
export class ExternalPickerSchema extends PickerSchema {
  declare readonly executable: string
  declare readonly type: "persistent" | "transient"

  static create(props: { id?: string; name?: string; type: "persistent" | "transient" }) {
    return new ExternalPickerSchema(props)
  }

  constructor({ executable, type, ...rest }: Dict) {
    super(rest)

    if (typeof executable !== "string" || executable === "") {
      throw Error("missing executable from ExternalPickerSchema")
    }

    if (type !== "persistent" && type !== "transient") {
      throw Error("missing or invalid type from ExternalPickerSchema")
    }

    this.type = type
    this.executable = typeof executable === "string" ? executable : ""
  }

  override toVariant(): Dict<GLib.Variant> {
    return Object.assign(super.toVariant(), {
      type: new GLib.Variant("s", this.type),
      executable: new GLib.Variant("s", this.executable),
    })
  }
}

@register
export class LayoutSchema extends PickerSchema {
  @property(Boolean) declare verticalGrid: boolean
  @property(Boolean) declare verticalButton: boolean
  @property(Number) declare limit: number
  @property(Number) declare breakpoint: number
  @property(Number) declare iconsize: number
  @property(Number) declare label: LabelLayout
  @property(Number) declare padding: number
  @property(Number) declare gap: number
  @property(Array) declare margin: number[]

  override sync({
    verticalGrid,
    verticalButton,
    limit,
    breakpoint,
    iconsize,
    label,
    padding,
    gap,
    margin,
    ...rest
  }: Dict): void {
    super.sync(rest)

    this.verticalGrid = typeof verticalGrid === "boolean" ? verticalGrid : false
    this.verticalButton = typeof verticalButton === "boolean" ? verticalButton : false
    this.limit = typeof limit === "number" ? limit : 6
    this.breakpoint = typeof breakpoint === "number" ? breakpoint : 1
    this.iconsize = typeof iconsize === "number" ? iconsize : 48
    this.label =
      typeof label === "number" ? ((label % 5) as LabelLayout) : LabelLayout.BOTH
    this.padding = typeof padding === "number" ? padding : 5
    this.gap = typeof gap === "number" ? gap : 2
    this.margin =
      Array.isArray(margin) && margin.every((m) => typeof m === "number")
        ? margin
        : [2, 0, 0, 0]
  }

  override toVariant(): Dict<GLib.Variant> {
    return Object.assign(super.toVariant(), {
      verticalGrid: new GLib.Variant("b", this.verticalGrid),
      verticalButton: new GLib.Variant("b", this.verticalButton),
      limit: new GLib.Variant("i", this.limit),
      breakpoint: new GLib.Variant("i", this.breakpoint),
      iconsize: new GLib.Variant("i", this.iconsize),
      label: new GLib.Variant("i", this.label),
      padding: new GLib.Variant("i", this.padding),
      gap: new GLib.Variant("i", this.gap),
      margin: new GLib.Variant("ai", this.margin),
    })
  }
}

@register
export class SearchPickerSchema extends LayoutSchema {
  declare readonly busName: string
  declare readonly objectPath: string
  declare readonly desktopId: string
  declare readonly appInfo: GioUnix.DesktopAppInfo | null

  @property(Boolean) declare copyOnly: boolean

  static create(props: {
    id?: string
    busName: string
    objectPath: string
    desktopId: string
  }) {
    return new SearchPickerSchema(props)
  }

  constructor({ busName, objectPath, desktopId, ...props }: Dict) {
    if (typeof busName !== "string") {
      throw Error("missing 'busName' in SearchPickerSchema")
    }
    if (typeof objectPath !== "string") {
      throw Error("missing 'objectPath' in SearchPickerSchema")
    }
    if (typeof desktopId !== "string") {
      throw Error("missing 'desktopId' in SearchPickerSchema")
    }

    const appInfo = GioUnix.DesktopAppInfo.new(desktopId)
    super({ ...props, name: appInfo?.get_name() || "Unknown" })
    this.busName = busName
    this.objectPath = objectPath
    this.desktopId = desktopId
    this.appInfo = appInfo
  }

  override sync({ copyOnly, ...rest }: Dict) {
    super.sync(rest)
    this.copyOnly = typeof copyOnly === "boolean" && copyOnly
  }

  override toVariant(): Dict<GLib.Variant> {
    return Object.assign(super.toVariant(), {
      type: new GLib.Variant("s", "search"),
      busName: new GLib.Variant("s", this.busName),
      objectPath: new GLib.Variant("s", this.objectPath),
      desktopId: new GLib.Variant("s", this.desktopId),
      copyOnly: new GLib.Variant("b", this.copyOnly),
    })
  }
}

@register
export class AppPickerSchema extends LayoutSchema {
  static create(props: { id?: string; name: string }) {
    return new AppPickerSchema(props)
  }

  override toVariant(): Dict<GLib.Variant> {
    return Object.assign(super.toVariant(), {
      type: new GLib.Variant("s", "app"),
    })
  }
}

function createSchema({ type, ...props }: Dict) {
  switch (type) {
    case "persistent":
    case "transient":
      return new ExternalPickerSchema({ type, ...props })
    case "search":
      return new SearchPickerSchema({ type, ...props })
    case "app":
      return new AppPickerSchema({ type, ...props })
  }
}

function isPickerListEqual(a: PickerSchema[], b: PickerSchema[]) {
  return a.length === b.length && a.every((p, i) => p === b[i])
}

function createSchemaCache() {
  const pickers = new Map<string, PickerSchema>()

  function filter(array: Array<PickerSchema | null>) {
    const kept = array.filter((item) => item instanceof PickerSchema)
    const keptIds = new Set(kept.map((picker) => picker.id))

    for (const id of pickers.keys()) {
      if (!keptIds.has(id)) {
        pickers.delete(id)
      }
    }

    return kept
  }

  function get(dict: Dict) {
    const id = dict.id
    if (typeof id !== "string" || id === "") {
      return null
    }

    let picker = pickers.get(id)
    if (picker) {
      picker.sync(dict)
      return picker
    }

    picker = createSchema(dict)
    if (picker) {
      pickers.set(id, picker)
      return picker
    }
    return null
  }

  return { filter, get }
}

export function createExtensionSettings(settings: Gio.Settings) {
  const schema = createExtensionSchema()
  const { commands, setCommands, searchPickers, setSearchPickers, ...rest } =
    createSettings(settings, schema)

  const searchPickerCache = createSchemaCache()
  const commandCache = createSchemaCache()

  return {
    settings,
    searchPickers: computed(
      () => searchPickerCache.filter(searchPickers().map(searchPickerCache.get)),
      { equals: isPickerListEqual },
    ),
    commands: computed(
      () => commandCache.filter(Object.values(commands()).map(commandCache.get)),
      { equals: isPickerListEqual },
    ),
    setCommands(commands: Record<string, PickerSchema>) {
      setCommands(
        Object.fromEntries(
          Object.entries(commands).map(([id, schema]) => [id, schema.toVariant()]),
        ),
      )
    },
    setSearchPickers(commands: Array<PickerSchema>) {
      setSearchPickers(commands.map((schema) => schema.toVariant()))
    },
    ...rest,
  }
}
