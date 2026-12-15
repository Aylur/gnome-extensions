import { register } from "gnim/gobject"
import { type Gnofi } from "./Gnofi"
import { Picker } from "./Picker"

export namespace HelpPicker {
  export type ReadableProps = Picker.ReadableProps<Picker>
  export type WritableProps = Picker.WritableProps

  export interface ConstructorProps extends Picker.ConstructorProps {
    gnofi: Gnofi
  }
}

@register
export class HelpPicker extends Picker<Picker> {
  declare $readableProperties: HelpPicker.ReadableProps
  declare $writableProperties: HelpPicker.WritableProps
  declare $constructOnlyProperties: HelpPicker.ConstructorProps

  private gnofi: Gnofi

  constructor({
    gnofi,
    icon = "dialog-question-symbolic",
    ...props
  }: HelpPicker.ConstructorProps) {
    super({ icon, ...props })
    this.gnofi = gnofi
  }

  override search(text: string): void {
    this.result = this.matches(text)
  }

  override activate(text: string): void {
    const [picker] = this.matches(text)
    if (picker) this.gnofi.enterCommand(picker)
  }

  private matches(text: string): Array<Picker> {
    const { commandLeader, pickers } = this.gnofi
    const prefix = text.startsWith(commandLeader)
      ? text.slice(commandLeader.length)
      : text

    return pickers.filter(
      (picker) =>
        !this.gnofi.isBuiltin(picker) &&
        picker.command.startsWith(prefix) &&
        picker.description,
    )
  }
}
