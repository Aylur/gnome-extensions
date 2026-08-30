import { register } from "gnim/gobject"
import { request, errorStr } from "./subprocess"
import { ExternalPicker } from "./ExternalPicker"
import Gio from "gi://Gio"

@register({ GTypeName: "GnofiTransientExternalPicker" })
export class TransientExternalPicker extends ExternalPicker {
  private cancellable?: Gio.Cancellable = new Gio.Cancellable()

  protected override async request(action: string, payload?: unknown) {
    try {
      this.handleRequest(
        await request(this.executable, [action, payload], this.cancellable),
      )
    } catch (error) {
      this.error(errorStr(error))
    }
  }

  public override destroy(): void {
    this.cancellable?.cancel()
    delete this.cancellable
  }
}
