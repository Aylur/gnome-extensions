import Clutter from "gi://Clutter"
import GObject from "gi://GObject"
import { appendChild, removeChild, type Buildable } from "gnim"
import { gtype, property, register, signal, type Annotations } from "gnim/gobject"
import { HelpPicker } from "./HelpPicker"
import { Picker } from "./Picker"
import { PickerGroup } from "./PickerGroup"

export namespace Gnofi {
  export type Mode = "dock" | "default" | "help" | "command"

  export type FocusDirection = "forward" | "backward" | "up" | "down" | "left" | "right"

  export interface KeyEvent {
    key: number
    ctrl?: boolean
    alt?: boolean
    sup?: boolean
    shift?: boolean
    focusedEntry?: boolean
  }

  export type SignalSignatures = GObject.Object.SignalSignatures &
    Annotations<Gnofi, "open" | "close" | "focusEntry" | "moveFocus">

  export interface ConstructorProps {
    commandLeader?: string
  }

  export type Props = Annotations<Gnofi, "commandLeader" | "isOpen" | "input" | "query">

  export type ReadableProps = Props &
    Annotations<Gnofi, "mode" | "activePicker" | "pickers">
}

function keyToChar(keyval: number): string | null {
  const unicode = Clutter.keysym_to_unicode(keyval)
  if (!unicode) return null

  const char = String.fromCodePoint(unicode)
  return /^[\p{L}\p{N}\p{M}\p{P}\p{S}\p{Zs}]$/u.test(char) ? char : null
}

@register
export class Gnofi extends GObject.Object implements Buildable {
  declare $signals: Gnofi.SignalSignatures
  declare $writableProperties: Gnofi.Props
  declare $readableProperties: Gnofi.ReadableProps

  private modifier_keys: ReadonlySet<number> = new Set([
    Clutter.KEY_Shift_L,
    Clutter.KEY_Shift_R,
    Clutter.KEY_Control_L,
    Clutter.KEY_Control_R,
    Clutter.KEY_Caps_Lock,
    Clutter.KEY_Shift_Lock,
    Clutter.KEY_Meta_L,
    Clutter.KEY_Meta_R,
    Clutter.KEY_Alt_L,
    Clutter.KEY_Alt_R,
    Clutter.KEY_Super_L,
    Clutter.KEY_Super_R,
    Clutter.KEY_Hyper_L,
    Clutter.KEY_Hyper_R,
    Clutter.KEY_ISO_Level3_Shift,
    Clutter.KEY_ISO_Level5_Shift,
    Clutter.KEY_Num_Lock,
  ])

  @property(Boolean) isOpen = false

  @property(String) get commandLeader() {
    return this._commandLeader
  }

  set commandLeader(leader: string) {
    if (this._commandLeader === leader) return
    this._commandLeader = leader
    this.notify("command-leader")
    this.refresh()
  }

  @property(String) get input() {
    return this._input
  }

  set input(input: string) {
    this.resolveInput(input)
  }

  @property(String) get query() {
    return this._query
  }

  set query(query: string) {
    if (this._mode === "command") {
      this.transition("command", this._active, query)
    } else {
      this.resolveInput(query)
    }
  }

  @property(gtype<Gnofi.Mode>(String)) get mode() {
    return this._mode
  }

  @property(gtype(Picker)) get activePicker() {
    return this._active
  }

  @property(Array) get pickers() {
    return [...this.registered.values()]
  }

  get dockPicker() {
    return this.registered.get("dock") ?? this.builtinDock
  }

  get defaultPicker() {
    return this.registered.get("default") ?? this.builtinDefaultPicker
  }

  get helpPicker() {
    return this.registered.get("help") ?? this.builtinHelpPicker
  }

  readonly builtinDefaultPicker = new PickerGroup({ command: "default" })
  readonly builtinHelpPicker: HelpPicker = new HelpPicker({
    command: "help",
    gnofi: this,
  })

  private readonly builtinDock = new Picker({ command: "dock" })
  private readonly registered = new Map<string, Picker>()

  private _commandLeader: string
  private _mode: Gnofi.Mode = "dock"
  private _active: Picker = this.builtinDock
  private _input = ""
  private _query = ""

  constructor(props?: Gnofi.ConstructorProps) {
    super()
    this._commandLeader = props?.commandLeader ?? ":"
  }

  @signal([String])
  open(input: string) {
    this.resolveInput(input)
    this.isOpen = true
    this.focusEntry()
  }

  @signal([])
  close() {
    this.isOpen = false
  }

  @signal([])
  focusEntry(): void {}

  @signal([gtype<Gnofi.FocusDirection>(String)])
  moveFocus(_direction: Gnofi.FocusDirection) {}

  reset() {
    this.resolveInput("")
  }

  addPicker(picker: Picker) {
    if (this.registered.get(picker.command) === picker) return
    this.registered.set(picker.command, picker)
    this.notify("pickers")
    this.refresh()
  }

  removePicker(picker: Picker) {
    if (this.registered.get(picker.command) !== picker) return
    this.registered.delete(picker.command)
    this.notify("pickers")
    this.refresh()
  }

  isBuiltin(picker: Picker) {
    return (
      picker === this.dockPicker ||
      picker === this.defaultPicker ||
      picker === this.helpPicker
    )
  }

  enterCommand(picker: Picker) {
    this.resolveInput(this.commandInput(picker, ""))
  }

  complete(): boolean {
    const completed = this._active.complete(this._query)
    if (typeof completed !== "string" || !completed || completed === this._query) {
      return false
    }

    this.query = completed

    this.focusEntry()
    return true
  }

  issueKey(event: Gnofi.KeyEvent): boolean {
    const { key, ctrl, alt, sup, focusedEntry = null } = event
    if (this.modifier_keys.has(key)) return false

    if (ctrl && key === Clutter.KEY_n) {
      this.moveFocus("forward")
      return true
    }

    if (ctrl && key === Clutter.KEY_p) {
      this.moveFocus("backward")
      return true
    }

    switch (key) {
      case Clutter.KEY_Escape:
        this.close()
        return true
      case Clutter.KEY_Return:
      case Clutter.KEY_KP_Enter:
        if (!focusedEntry) return false
        this._active.activate(this._query)
        return true
      case Clutter.KEY_Tab:
        if (focusedEntry && this.complete()) return true
        this.moveFocus("forward")
        return true
      case Clutter.KEY_ISO_Left_Tab:
        this.moveFocus("backward")
        return true
      case Clutter.KEY_BackSpace:
        if (focusedEntry && this._mode === "command" && this._query === "") {
          this.resolveInput(`${this._commandLeader}${this._active.command}`)
          this.focusEntry()
          return true
        }
        if (!focusedEntry) {
          this.query = Array.from(this._query).slice(0, -1).join("")
          this.focusEntry()
          return true
        }
        return false
      case Clutter.KEY_Down:
        this.moveFocus("down")
        return true
      case Clutter.KEY_Up:
        return this.moveFocusFromList(focusedEntry, "up")
      case Clutter.KEY_Left:
        return this.moveFocusFromList(focusedEntry, "left")
      case Clutter.KEY_Right:
        return this.moveFocusFromList(focusedEntry, "right")
      default: {
        if (focusedEntry || ctrl || alt || sup) return false
        const char = keyToChar(key)
        if (!char) return false
        this.query = this._query + char
        this.focusEntry()
        return true
      }
    }
  }

  [appendChild](object: GObject.Object) {
    if (object instanceof Picker) {
      this.addPicker(object)
      return true
    }
    return false
  }

  [removeChild](object: GObject.Object) {
    if (object instanceof Picker) {
      this.removePicker(object)
      return true
    }
    return false
  }

  private resolveInput(input: string, search = true) {
    const [mode, picker, query] = this.resolve(input)
    this.transition(mode, picker, query, input, search)
  }

  private refresh() {
    if (
      this._mode === "command" &&
      this.registered.get(this._active.command) === this._active
    ) {
      this.transition("command", this._active, this._query, null, false)
    } else {
      this.resolveInput(this._input, false)
    }
  }

  private resolve(input: string): [Gnofi.Mode, Picker, string] {
    const leader = this._commandLeader

    if (input === "") {
      return ["dock", this.dockPicker, input]
    }

    if (leader === "" || !input.startsWith(leader)) {
      return ["default", this.defaultPicker, input]
    }

    const rest = input.slice(leader.length)
    const space = rest.search(/\s/)
    if (space >= 0) {
      const picker = this.registered.get(rest.slice(0, space))
      if (picker && !this.isBuiltin(picker)) {
        return ["command", picker, rest.slice(space).trimStart()]
      }
    }

    return ["help", this.helpPicker, input]
  }

  private transition(
    mode: Gnofi.Mode,
    picker: Picker,
    query: string,
    input: string | null = null,
    search = true,
  ) {
    input = mode === "command" ? this.commandInput(picker, query) : (input ?? "")

    const previous = this._active
    const changed = previous !== picker || this._query !== query

    if (previous !== picker) {
      previous.clear()
    }

    this.freeze_notify()
    if (this._mode !== mode) {
      this._mode = mode
      this.notify("mode")
    }
    if (this._active !== picker) {
      this._active = picker
      this.notify("active-picker")
    }
    if (this._input !== input) {
      this._input = input
      this.notify("input")
    }
    if (this._query !== query) {
      this._query = query
      this.notify("query")
    }
    this.thaw_notify()

    if (search || changed) {
      picker.search(query)
    }
  }

  private commandInput(picker: Picker, query: string) {
    return `${this._commandLeader}${picker.command} ${query}`
  }

  private moveFocusFromList(
    focusedEntry: boolean | null,
    direction: Gnofi.FocusDirection,
  ) {
    if (focusedEntry) return false
    this.moveFocus(direction)
    return true
  }
}
