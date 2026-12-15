import type GObject from "gi://GObject?version=2.0"
import { appendChild, onCleanup, removeChild, type Buildable } from "gnim"
import { property, register, type Annotations } from "gnim/gobject"
import { Picker } from "./Picker"

export namespace PickerGroup {
  type Props = Picker.Props & Annotations<PickerGroup, "searchDelay" | "searching">

  export type ReadableProps = Props &
    Picker.ReadableProps &
    Annotations<PickerGroup, "pickers">
  export type WritableProps = Props & Picker.WritableProps

  export interface ConstructorProps extends Picker.ConstructorProps {
    searchDelay?: number
  }
}

@register
export class PickerGroup extends Picker implements Buildable {
  declare $readableProperties: PickerGroup.ReadableProps
  declare $writableProperties: PickerGroup.WritableProps

  private debounce?: ReturnType<typeof setTimeout>
  #pickers = new Map<Picker, () => void>()

  @property(Number) searchDelay
  @property(Boolean) searching = false

  @property(Array) get pickers(): Array<Picker> {
    return [...this.#pickers.keys()]
  }

  override get result() {
    return this.pickers.flatMap((p) => p.result)
  }

  constructor({
    icon = "system-search-symbolic",
    searchDelay = 0,
    ...props
  }: PickerGroup.ConstructorProps) {
    super({ icon, ...props })
    this.searchDelay = searchDelay

    onCleanup(() => this.cancel())
  }

  addPicker(picker: Picker) {
    const id = picker.connect("notify::result", () => {
      this.notify("result")
    })

    this.#pickers.set(picker, () => picker.disconnect(id))
    this.notify("pickers")
  }

  removePicker(picker: Picker) {
    const cleanup = this.#pickers.get(picker)
    if (!cleanup) return
    cleanup()
    this.#pickers.delete(picker)
    this.notify("pickers")
    this.notify("result")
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

  override clear(): void {
    this.cancel()
    super.clear()
    this.pickers.forEach((p) => p.clear())
  }

  override activate(text: string): void {
    super.activate(text)
    for (const provider of this.pickers) {
      if (provider.result.length >= 1) {
        return provider.activate(text)
      }
    }
    const [first] = this.pickers
    if (first) first.activate(text)
  }

  override search(text: string): void {
    this.cancel()
    this.searching = true

    this.debounce = setTimeout(() => {
      delete this.debounce
      super.search(text)
      for (const picker of this.pickers) {
        picker.search(text)
      }
      this.searching = false
    }, this.searchDelay)
  }

  private cancel() {
    if (this.debounce) {
      clearTimeout(this.debounce)
      delete this.debounce
    }
    this.searching = false
  }
}
