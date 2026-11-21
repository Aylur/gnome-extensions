import { type Annotations, property, register } from "gnim/gobject"
import { type Gnofi } from "./Gnofi"
import { Picker } from "./Picker"

export namespace HelpPicker {
  type Props = Annotations<HelpPicker, "showAll" | "enableCompletion">

  export type ReadableProps = Props & Picker.ReadableProps<Picker>
  export type WritableProps = Props & Picker.WritableProps

  export interface ConstructorProps extends Picker.ConstructorProps {
    picker: Gnofi
  }
}

@register
export class HelpPicker extends Picker<Picker> {
  declare $readableProperties: HelpPicker.ReadableProps
  declare $writableProperties: HelpPicker.WritableProps
  declare $constructOnlyProperties: HelpPicker.ConstructorProps

  @property(Boolean) showAll = false
  @property(Boolean) enableCompletion = false

  private picker: Gnofi

  constructor({
    picker,
    icon = "dialog-question-symbolic",
    ...props
  }: HelpPicker.ConstructorProps) {
    super({ icon, ...props })
    this.picker = picker
  }

  override complete(text: string): string {
    if (this.enableCompletion) {
      const p = this.search(text).at(0)
      return p ? `${this.picker.commandLeader}${p.command} ` : ""
    }
    return ""
  }

  override activate(text: string | Picker): void {
    const p = text instanceof Picker ? text : this.search(text).at(0)
    if (p) this.picker.text = `${this.picker.commandLeader}${p.command} `
  }

  override search(text: string): Array<Picker> {
    const { commandLeader, pickers } = this.picker
    return (this.result = this.showAll
      ? pickers
      : pickers.filter(
          (picker) =>
            picker.command.startsWith(text.slice(commandLeader.length)) &&
            picker.description,
        ))
  }
}
