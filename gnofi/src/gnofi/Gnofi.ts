import { appendChild, removeChild, type Buildable } from "gnim"
import { type Annotations, gtype, Object, property, register, signal } from "gnim/gobject"
import { HelpPicker } from "./HelpPicker"
import { Picker } from "./Picker"
import { PickerGroup } from "./PickerGroup"
import Clutter from "gi://Clutter?version=18"

export namespace Gnofi {
  export interface KeyEvent {
    key: number
    ctrl?: boolean
    alt?: boolean
    sup?: boolean
    shift?: boolean
    focusedEntry?: boolean
  }

  export type KeyHandler = (event: Gnofi.KeyEvent) => boolean | void

  export type FocusTarget =
    "forward" | "backward" | "entry" | "up" | "down" | "right" | "left"

  export type SignalSignatures = Object.SignalSignatures &
    Annotations<Gnofi, "focus" | "close" | "open" | "clearEntry">

  export interface ConstructorProps {
    commandLeader?: string
    visibleCommand?: boolean
  }

  export type Props = Annotations<
    Gnofi,
    "commandLeader" | "visibleCommand" | "isOpen" | "activePicker" | "text"
  >

  export type ReadableProps = Props & Annotations<Gnofi, "search" | "pickers">
}

@register
export class Gnofi extends Object implements Buildable {
  declare $signals: Gnofi.SignalSignatures
  declare $writableProperties: Gnofi.Props
  declare $readableProperties: Gnofi.ReadableProps

  @property(String) commandLeader
  @property(Boolean) visibleCommand
  @property(Boolean) isOpen = false

  @property(String) get text() {
    return this._text
  }

  set text(text: string) {
    this._text = text
    this.onText(text)
    this.notify("text")
    this.notify("search")
  }

  @property(String) get search() {
    return this.parseInput()[0]
  }

  @property(gtype(Picker)) get activePicker() {
    return this._activePicker
  }

  set activePicker(picker: Picker<unknown>) {
    if (this._activePicker !== picker) {
      this._activePicker.clear()
      this._activePicker = picker
      this.notify("active-picker")
    }
  }

  get builtinDefaultPicker() {
    return this._defaultPicker
  }

  get builtinHelpPicker() {
    return this._helpPicker
  }

  @property(Array)
  get pickers() {
    return [...this._pickers.values()]
  }

  @signal([])
  close() {
    this.isOpen = false
  }

  @signal([String])
  open(text: string) {
    this.activePicker = this.dockPicker
    this.text = text
    this.isOpen = false
    this.isOpen = true
    this.focus("entry")
  }

  @signal([gtype<Gnofi.FocusTarget>(String)])
  focus(target: Gnofi.FocusTarget): void {
    return void target
  }

  @signal([])
  clearEntry() {
    if (this.isDefault(this.activePicker)) {
      this.text = ""
    } else {
      const { command } = this.activePicker
      if (this.visibleCommand) {
        this.text = `${this.commandLeader}${command} `
      } else {
        this.text = ""
      }
    }
  }

  private _text = ""
  private _pickers = new Map<string, Picker>()
  private _dockPicker = new Picker({ command: "dock" })
  private _helpPicker = new HelpPicker({ command: "help", picker: this })
  private _defaultPicker = new PickerGroup({ command: "default" })
  private _activePicker = this._dockPicker

  private keyToChar(key: number): string | null {
    const unicode = Clutter.keysym_to_unicode(key)
    if (!unicode) return null

    const char = String.fromCodePoint(unicode)
    return /^[\p{L}\p{N}\p{M}\p{P}\p{S}\p{Zs}]$/u.test(char) ? char : null
  }

  constructor(props?: Gnofi.ConstructorProps) {
    super()
    this.commandLeader = props?.commandLeader ?? ":"
    this.visibleCommand = props?.visibleCommand ?? false
  }

  get dockPicker() {
    return this._pickers.get("dock") ?? this._dockPicker
  }

  get defaultPicker() {
    return this._pickers.get("default") ?? this._defaultPicker
  }

  get helpPicker() {
    return this._pickers.get("help") ?? this._helpPicker
  }

  addPicker(...pickers: Picker[]) {
    for (const picker of pickers) {
      if (picker.command === "dock" && this.activePicker === this.dockPicker) {
        this.activePicker = picker
        picker.search(this.text)
      }
      this._pickers.set(picker.command, picker)
      this.notify("pickers")
    }
  }

  removePicker(command: string) {
    this._pickers.delete(command)
    this.notify("pickers")
  }

  isDefault(picker: Picker) {
    return (
      picker === this.defaultPicker ||
      picker === this.dockPicker ||
      picker === this.helpPicker
    )
  }

  [appendChild](object: Object) {
    if (object instanceof Picker) {
      this.addPicker(object)
      return true
    }
    return false
  }

  [removeChild](object: Object) {
    if (object instanceof Picker) {
      this.removePicker(object.command)
      return true
    }
    return false
  }

  private parseInput(): [string, Picker?] {
    const { text, commandLeader, _pickers: pickers, defaultPicker } = this

    if (text.startsWith(commandLeader)) {
      const whitespaceIndex = text.search(/\s/)
      const [cmd, args] =
        whitespaceIndex === -1
          ? [text, ""]
          : [text.slice(0, whitespaceIndex), text.slice(whitespaceIndex)]

      const command = cmd.replace(commandLeader, "")
      return [args, pickers.get(command)]
    }

    return [text, defaultPicker]
  }

  private onText(text: string) {
    // 0. command mode
    if (!this.isDefault(this.activePicker) && !this.visibleCommand) {
      return this.activePicker.search(text)
    }

    // 1. dock mode
    if (text === "") {
      return (this.activePicker = this.dockPicker).search(text)
    }

    // 2. default mode
    if (!text.startsWith(this.commandLeader)) {
      return (this.activePicker = this.defaultPicker).search(text)
    }

    const [txt, picker] = this.parseInput()

    // 3. command mode
    if (picker && !this.isDefault(picker) && txt !== "") {
      if (!this.visibleCommand) this.text = txt.trim()
      return (this.activePicker = picker).search(txt)
    }

    // 4. help mode
    return (this.activePicker = this.helpPicker).search(text)
  }

  private onActivate(): void {
    if (this.visibleCommand) {
      const [txt, picker] = this.parseInput()
      picker?.activate(txt)
    } else {
      this.activePicker.activate(this.text)
    }
  }

  private onComplete() {
    let complete: string | boolean

    if (this.visibleCommand) {
      const [txt, picker] = this.parseInput()
      complete = picker?.complete(txt) ?? ""
      if (typeof complete === "string" && complete) {
        return picker ? `${this.commandLeader}${picker.command} ${complete}` : complete
      }
    } else {
      complete = this.activePicker.complete(this.text)
      if (typeof complete === "string" && complete) {
        return complete
      }
    }
  }

  private keyHandlers = new Map<number, Set<Gnofi.KeyHandler>>()

  addKeyHandler(handler: Gnofi.KeyHandler, priority = 100) {
    const handlers = this.keyHandlers.get(priority) ?? new Set()
    handlers.add(handler)
    this.keyHandlers.set(priority, handlers)
  }

  removeKeyHandler(handler: Gnofi.KeyHandler, priority = 100) {
    const handlers = this.keyHandlers.get(priority)
    if (handlers) {
      handlers.delete(handler)
      if (handlers.size === 0) {
        this.keyHandlers.delete(priority)
      }
    }
  }

  issueKey(event: Gnofi.KeyEvent): boolean {
    const handlers = [...this.keyHandlers]
      .toSorted(([a], [b]) => a - b)
      .flatMap(([, handlers]) => [...handlers].toReversed())

    for (const handler of handlers) {
      if (handler(event)) {
        return true
      }
    }

    const { key, focusedEntry, ctrl, alt, sup } = event

    if (ctrl) {
      switch (key) {
        case Clutter.KEY_n: {
          this.focus("forward")
          return true
        }
        case Clutter.KEY_p: {
          this.focus("backward")
          return true
        }
      }
    }

    switch (key) {
      case Clutter.KEY_Escape: {
        this.close()
        return true
      }
      case Clutter.KEY_Return: {
        if (focusedEntry) {
          this.onActivate()
          return true
        }
        break
      }
      case Clutter.KEY_Tab: {
        if (focusedEntry) {
          const complete = this.onComplete()
          if (complete && this.text !== complete) {
            this.text = complete
            this.focus("entry")
            return true
          }
        }

        this.focus("forward")
        return true
      }
      case Clutter.KEY_ISO_Left_Tab: {
        this.focus("backward")
        return true
      }
      case Clutter.KEY_BackSpace: {
        if (
          focusedEntry &&
          !this.visibleCommand &&
          !this.isDefault(this.activePicker) &&
          this.text === ""
        ) {
          const { command } = this.activePicker
          this.activePicker = this.dockPicker
          this.text = `${this.commandLeader}${command}`
          this.focus("entry")
          return true
        }

        if (!focusedEntry) {
          this.text = this.text.slice(0, -1)
          this.focus("entry")
          return true
        }

        return false
      }
      case Clutter.KEY_Down: {
        this.focus("down")
        return true
      }
      case Clutter.KEY_Up: {
        if (!focusedEntry) {
          this.focus("up")
          return true
        }
        break
      }
      case Clutter.KEY_Right: {
        if (!focusedEntry) {
          this.focus("right")
          return true
        }
        break
      }
      case Clutter.KEY_Left: {
        if (!focusedEntry) {
          this.focus("left")
          return true
        }
        break
      }
      case Clutter.KEY_Shift_L:
      case Clutter.KEY_Shift_R:
      case Clutter.KEY_Control_L:
      case Clutter.KEY_Control_R: {
        break
      }
      default: {
        if (!focusedEntry && !ctrl && !alt && !sup) {
          const char = this.keyToChar(key)
          if (char) {
            this.text += char
            this.focus("entry")
            return true
          }
        }
      }
    }

    return false
  }
}
