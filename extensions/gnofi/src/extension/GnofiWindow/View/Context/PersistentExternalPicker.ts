import { register } from "gnim/gobject"
import { ExternalPicker } from "./ExternalPicker"
import { errorStr, subprocess } from "./subprocess"
import { onCleanup } from "gnim"
import { useExtension } from "#/extension/index"

@register
export class PersistentExternalPicker extends ExternalPicker {
  declare private proc?: ReturnType<typeof subprocess>

  constructor(props: ExternalPicker.ConstructorProps) {
    super(props)

    const { onDisable } = useExtension()

    try {
      this.proc = subprocess({
        executable: this.executable,
        onError: this.error.bind(this),
        onRequest: (req) => {
          try {
            this.handleRequest(req)
          } catch (error) {
            this.error(errorStr(error))
          }
        },
      })
    } catch (error) {
      this.error(errorStr(error))
    }

    const cancelDisableHandler = onDisable(() => this.proc?.disable())

    onCleanup(() => {
      this.proc?.disable()
      cancelDisableHandler()
    })
  }

  protected override async request(action: string, payload?: unknown) {
    if (!this.proc) {
      this.error("cannot send request: subprocess failed")
    }

    this.proc?.request(action, payload)
  }
}
