import GObject from "gi://GObject"
import { type Annotations, property, register, signal } from "gnim/gobject"

export namespace Picker {
  export type Props = Annotations<Picker, "command" | "description" | "hint" | "icon">
  export type WritableProps = Props
  export type ReadableProps<T = unknown> = Props & Annotations<Picker<T>, "result">

  export interface ConstructorProps {
    command: string
    description?: string
    hint?: string
    icon?: string
  }

  export type SignalSignatures = GObject.Object.SignalSignatures &
    Annotations<Picker, "clear" | "search" | "activate" | "complete">
}

@register
export class Picker<T = unknown> extends GObject.Object {
  declare $signals: Picker.SignalSignatures
  declare $readableProperties: Picker.ReadableProps<T>
  declare $writableProperties: Picker.WritableProps

  @property(String) command
  @property(String) description
  @property(String) hint
  @property(String) icon

  private _result = new Array<T>()

  @property(Array) get result(): Array<T> {
    return this._result
  }

  protected set result(result: Array<T>) {
    this._result = result
    this.notify("result")
  }

  @signal([])
  clear() {
    this._result = []
    this.notify("result")
  }

  @signal([String])
  search(text: string): void {
    return void text
  }

  @signal([String])
  activate(text: string): void {
    return void text
  }

  @signal([String], String, {
    default: false,
    accumulator: GObject.AccumulatorType.FIRST_WINS,
  })
  complete(text: string): string {
    throw text
  }

  constructor({ command, description, hint, icon }: Picker.ConstructorProps) {
    super()
    this.command = command ?? ""
    this.hint = hint ?? ""
    this.description = description ?? ""
    this.icon = icon ?? "system-search-symbolic"
  }
}
