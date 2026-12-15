import { type Annotations, gtype, property, register, signal } from "gnim/gobject"
import { Gnofi, Picker } from "#/gnofi"
import type { Request } from "./subprocess"
import { onCleanup } from "gnim"

type Settings = Record<string | number, unknown>

/**
 * The {@link ExternalPicker.prototype.action} data type is an object.
 * But we want to be able to request primitive types in which case
 * this symbol is used to mark the value on an object.
 */
const actionData = Symbol("action data")

type Data = Record<string | number, unknown> | { [actionData]: unknown }

export namespace ExternalPicker {
  export type SignalSignatures = Picker.SignalSignatures &
    Annotations<ExternalPicker, "setProps" | "action" | "warning" | "error" | "log">

  export type ReadableProps = Picker.ReadableProps &
    Annotations<ExternalPicker, "settings">

  export type ConstructorProps = Picker.ConstructorProps & {
    gnofi: Gnofi
    executable: string
  }
}

function isFocusDirection(target: unknown): target is Gnofi.FocusDirection {
  const directions: Array<Gnofi.FocusDirection> = [
    "left",
    "right",
    "backward",
    "forward",
    "up",
    "down",
  ]

  return directions.some((d) => d === target)
}

// TODO:
// Support inhibiting keybindings
// for example to handle `<Ctrl>1` through `<Ctrl>9`

@register
export abstract class ExternalPicker extends Picker<unknown> {
  declare $signals: ExternalPicker.SignalSignatures
  declare $readableProperties: ExternalPicker.ReadableProps

  static readonly actionData = actionData

  readonly executable: string
  private gnofi: Gnofi
  private delay: number = 0
  private debounce?: ReturnType<typeof setTimeout>

  @property(Object) settings: Record<string | number, unknown> = {}

  @signal([String, Object])
  setProps(id: string, props: object): void {
    void [id, props]
  }

  @signal([String])
  error(error: string): void {
    void error
  }

  @signal([String])
  warning(warning: string): void {
    void warning
  }

  @signal([String])
  log(log: string): void {
    void log
  }

  @signal([gtype<Data>(Object)])
  action(data: Data) {
    if (actionData in data) {
      this.request("action", data[actionData])
    } else {
      this.request("action", data)
    }
  }

  override clear(): void {
    super.clear()
    this.request("clear")
  }

  override search(text: string): void {
    if (this.debounce) clearTimeout(this.debounce)

    this.debounce = setTimeout(() => {
      super.search(text)
      this.request("search", text)
    }, this.delay)
  }

  override activate(text: string): void {
    super.activate(text)
    this.request("activate", text)
  }

  override complete(text: string): string {
    this.request("complete", text)
    return ""
  }

  constructor({ gnofi, executable, ...props }: ExternalPicker.ConstructorProps) {
    super(props)
    this.gnofi = gnofi
    this.executable = executable

    onCleanup(() => {
      if (this.debounce) clearTimeout(this.debounce)
      delete this.debounce
    })
  }

  protected handleRequest([action, payload]: Request) {
    if (!action) return

    switch (action) {
      case "ignore": {
        break
      }
      case "settings": {
        if (payload === null || typeof payload !== "object") {
          throw Error("invalid setting calls: payload not an object")
        }

        const o = payload as Record<string, unknown>

        if (typeof o.description === "string") this.description = o.description
        if (typeof o.icon === "string") this.icon = o.icon
        if (typeof o.delay === "number") this.delay = o.delay
        if (typeof o.hint === "string") this.hint = o.hint

        this.settings = payload as Settings
        break
      }
      case "result": {
        if (!Array.isArray(payload)) {
          return this.error("invalid result call: payload is not an array")
        }

        this.result = payload
        break
      }
      case "result:push": {
        this.result.push(payload)
        this.notify("result")
        break
      }
      case "result:pop": {
        this.result.pop()
        this.notify("result")
        break
      }
      case "result:unshift": {
        this.result.unshift(payload)
        this.notify("result")
        break
      }
      case "result:shift": {
        this.result.shift()
        this.notify("result")
        break
      }
      case "result:slice": {
        let start: number, end: number | undefined

        if (!Array.isArray(payload)) {
          return this.error("invalid result:slice call: payload is not a tuple")
        }

        if (payload.length === 2) {
          ;[start, end] = payload
        } else if (payload.length === 1) {
          ;[start] = payload
        } else {
          return this.error(
            "invalid result:slice call: tuple should have 1 or 2 elements",
          )
        }

        if (typeof start !== "number") {
          return this.error(
            "invalid result:slice call: start parameter has to be a number",
          )
        }

        if (payload.length === 2 && typeof end !== "number") {
          return this.error("invalid result:slice call: end parameter has to be a number")
        }

        this.result = this.result.slice(start, end)
        break
      }
      case "result:remove": {
        if (typeof payload !== "number") {
          return this.error("invalid result:remove call: payload is not an index number")
        }

        const item = this.result.at(payload)
        if (!item) {
          return this.error(`invalid result:remove call: no item with index "${payload}"`)
        }

        this.result = this.result.filter((i) => i !== item)
        break
      }
      case "set-props": {
        if (typeof payload !== "object" || payload === null) {
          return this.error("invalid set call: payload is not an object")
        }

        if (!("$" in payload) || typeof payload.$ !== "string") {
          return this.error("invalid set call: payload is missing ref id")
        }

        const { $, ...props } = payload
        this.setProps($, props)
        break
      }
      case "text":
        if (typeof payload !== "string") {
          return this.error(`invalid text call: payload is not a string`)
        }
        this.gnofi.query = payload
        break
      case "close": {
        this.gnofi.close()
        break
      }
      case "open": {
        this.gnofi.open(typeof payload === "string" ? payload : "")
        break
      }
      case "focus": {
        if (payload === "entry") {
          this.gnofi.focusEntry()
        } else if (isFocusDirection(payload)) {
          this.gnofi.moveFocus(payload)
        } else {
          return this.error(
            `invalid focus call: payload "${payload}" is not a valid focus target`,
          )
        }
        break
      }
      case "log": {
        this.log(`${payload}`)
        break
      }
      case "log:warning": {
        this.warning(`${payload}`)
        break
      }
      case "log:error": {
        this.error(`${payload}`)
        break
      }
      case "batch": {
        if (Array.isArray(payload)) {
          payload.map((req: Request) => this.handleRequest(req))
        }
        break
      }
      default: {
        this.error(`unknown request action '${action}'`)
        break
      }
    }
  }

  protected async request(action: string, payload?: unknown): Promise<void> {
    void [action, payload]
    throw Error("missing implementation")
  }
}
