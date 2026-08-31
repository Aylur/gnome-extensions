import { register } from "gnim/gobject"
import { request, errorStr } from "./subprocess"
import { ExternalPicker } from "./ExternalPicker"
import Gio from "gi://Gio"
import { onCleanup } from "gnim"

@register({ GTypeName: "GnofiTransientExternalPicker" })
export class TransientExternalPicker extends ExternalPicker {
  private cancellable?: Gio.Cancellable = new Gio.Cancellable()

  constructor(props: ExternalPicker.ConstructorProps) {
    super(props)

    onCleanup(() => {
      this.cancellable?.cancel()
      delete this.cancellable
    })
  }

  protected override async request(action: string, payload?: unknown) {
    try {
      this.handleRequest(
        await request(this.executable, [action, payload], this.cancellable),
      )
    } catch (error) {
      this.error(errorStr(error))
    }
  }
}
