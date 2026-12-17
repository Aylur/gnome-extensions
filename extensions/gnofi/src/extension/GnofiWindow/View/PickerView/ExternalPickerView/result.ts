import { useExtension } from "#/extension/index"
import Grid from "#/extension/widgets/Grid"
import gi from "gi"
import Clutter from "gi://Clutter"
import GIRepository from "gi://GIRepository"
import GObject from "gi://GObject"
import St from "gi://St"
import { connectSignal, newObject } from "gnim"
import { ExternalPicker } from "../../Context/ExternalPicker"
import { errorStr } from "../../Context/subprocess"

function kebabify(str: string) {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replaceAll("_", "-")
    .toLowerCase()
}

const widgets: Record<string, typeof St.Widget> = {
  Label: St.Label,
  Box: St.BoxLayout,
  Icon: St.Icon,
  Button: St.Button,
  Grid: Grid,
}

type Node =
  [keyof typeof widgets] | [keyof typeof widgets, Record<string, unknown>, ...Node[]]

function renderNode(
  [node, props = {}, ...children]: Node,
  refs: Map<string, Clutter.Actor>,
  action: (data: unknown) => void,
): St.Widget {
  const { gnofi } = useExtension()

  let refId: string
  const Ctor = widgets[node]

  if (!Ctor) {
    throw Error(`unknown node ${node}`)
  }

  // TODO: consider renaming this to `ref` to imitate Gnim
  if ("$" in props && typeof props.$ === "string" && props.$ !== "") {
    refId = props.$
  }

  if (Ctor === St.Button) {
    props.canFocus = props.canFocus ?? props.can_focus ?? props["can-focus"] ?? true
  }

  for (const [key, value] of Object.entries(props)) {
    // TODO: should make event handlers start with `on:`
    // to avoid clashing with properties that start with on, for example `online`
    if (key.startsWith("on")) {
      props[key] = () => action(value)
    }

    // convert strings to enums when needed
    if (typeof value === "string") {
      const type = Ctor.find_property(kebabify(key))?.value_type
      if (type && GObject.type_is_a(type, GObject.TYPE_ENUM)) {
        const repo =
          GIRepository.__version__ === "2.0"
            ? GIRepository.Repository.get_default()
            : GIRepository.Repository.dup_default()

        const namespace = repo.find_by_gtype(type)?.get_namespace()
        const name = repo.find_by_gtype(type)?.get_name()
        if (namespace && name) {
          // @ts-expect-error unknown namespace
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const ns: any = gi.require(namespace)
          props[key] = ns[name][value.toUpperCase()]
        }
      }
    }
  }

  function init(self: St.Widget) {
    if (refId) refs.set(refId, self)
    if (self instanceof St.Button) {
      self.add_style_class_name("popup-menu-item")
      self.connect("key-press-event", (_, event) => {
        return gnofi.issueKey({
          focusedEntry: false,
          ctrl: event.has_control_modifier(),
          shift: event.has_shift_modifier(),
          key: event.get_key_symbol(),
        })
      })
      self.connect("key-focus-in", () => {
        self.add_style_pseudo_class("selected")
      })
      self.connect("key-focus-out", () => {
        self.remove_style_pseudo_class("selected")
      })
    }
  }

  return newObject(Ctor, {
    ...props,
    ref: init,
    children: children.map((node) => renderNode(node, refs, action)),
  })
}

function validateNode(result: unknown[]): result is Node {
  const [node, props = {}] = result

  if (typeof node !== "string" || !widgets[node]) {
    throw Error(`invalid result: unknown component "${node}"`)
  }

  if (typeof props !== "object") {
    throw Error(`invalid result: component props "${props}" is not an object`)
  }

  return true
}

export function renderItem(props: { picker: ExternalPicker; result: unknown }) {
  const { picker, result } = props

  const refs = new Map<string, Clutter.Actor>()

  const action = (data: unknown) => {
    picker.action(
      typeof data === "object" && data !== null
        ? (data as Record<string | number, unknown>)
        : { [ExternalPicker.actionData]: data },
    )
  }

  if (!Array.isArray(result)) {
    picker.error(`invalid result: "${result}" is not a tuple`)
    return St.Label.new(String(result))
  }

  connectSignal(picker, "set-props", (ref, props) => {
    const object = refs?.get(ref)
    if (object) Object.assign(object, props)
  })

  try {
    if (validateNode(result)) {
      return renderNode(result, refs, action)
    }
  } catch (error) {
    const e = errorStr(error)
    picker.error(e)
    return St.Label.new(String(error))
  }
}
