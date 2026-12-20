import GLib from "gi://GLib"
import { onCleanup } from "gnim"
import {
  call,
  createInterfaceInfo,
  exportObject,
  method,
  signal,
  signalSubscribe,
  type InferImplementation,
  type ServiceEmitter,
} from "gnim/dbus"

const GNOME_SHELL_NAME = "org.gnome.Shell"
const GNOFI_OBJECT_PATH = "/org/gnome/Shell/Extensions/Gnofi"
const GNOFI_DOMAIN = "org.gnome.Shell.Extensions.Gnofi"

abstract class GnofiService {
  abstract readonly interface: ReturnType<typeof createInterfaceInfo>

  readonly options = Object.freeze({
    name: GNOME_SHELL_NAME,
    objectPath: GNOFI_OBJECT_PATH,
  })

  exportService<T extends InferImplementation<this["interface"]>>(
    createImplementation: (
      emitter: ServiceEmitter<this["interface"]["$declarations"]>,
    ) => T,
  ) {
    let implementation: T
    const unexport = exportObject(
      this.interface,
      (emitter) => (implementation = createImplementation(emitter)),
      this.options,
    )
    onCleanup(unexport)
    return implementation!
  }
}

export class GnofiExtension extends GnofiService {
  readonly interface = createInterfaceInfo(`${GNOFI_DOMAIN}.Extension`, {
    Open: method({ name: "text", type: "s" }),
    SendTipMessage: method(),
  })

  async sendTipMessageRemote() {
    return call(this.interface, "SendTipMessage", [], this.options)
  }
}

export class GnofiLogger extends GnofiService {
  readonly interface = createInterfaceInfo(`${GNOFI_DOMAIN}.Logger`, {
    Log: signal(
      { name: "object", type: "s" },
      { name: "log", type: "s" },
      { name: "level", type: "i" },
      { name: "timestamp", type: "t" },
    ),
    Cleared: signal({ name: "object", type: "s" }),
    Clear: method({ name: "object", type: "s" }),
    GetLogs: method([{ name: "object", type: "s" }], [{ name: "logs", type: "a(sit)" }]),
  })

  onLogRemote(
    callback: (objectId: string, log: string, level: number, stamp: number) => void,
  ) {
    onCleanup(signalSubscribe(this.interface, "Log", callback, this.options))
  }

  onClearedRemote(callback: (objectId: string) => void) {
    onCleanup(signalSubscribe(this.interface, "Cleared", callback, this.options))
  }

  async clearRemote(objectId: string) {
    return call(this.interface, "Clear", [objectId], this.options)
  }

  async getLogsRemote(objectId: string) {
    return call(this.interface, "GetLogs", [objectId], this.options)
  }
}

export class ShellExtensions {
  readonly #interface = createInterfaceInfo("org.gnome.Shell.Extensions", {
    GetExtensionInfo: method(
      [{ name: "uuid", type: "s" }],
      [{ name: "info", type: "a{sv}" }],
    ),
    EnableExtension: method(
      [{ name: "uuid", type: "s" }],
      [{ name: "success", type: "b" }],
    ),
    DisableExtension: method(
      [{ name: "uuid", type: "s" }],
      [{ name: "success", type: "b" }],
    ),
  })

  readonly #options = Object.freeze({
    name: GNOME_SHELL_NAME,
    objectPath: "/org/gnome/Shell",
  })

  async getExtensionInfoRemote(uuid: string) {
    return call(this.#interface, "GetExtensionInfo", [uuid], this.#options)
  }

  async restartRemote(uuid: string) {
    await call(this.#interface, "DisableExtension", [uuid], this.#options)
    await call(this.#interface, "EnableExtension", [uuid], this.#options)
  }
}

export class Notifications {
  #interface = createInterfaceInfo("org.freedesktop.Notifications", {
    Notify: method(["s", "u", "s", "s", "s", "as", "a{sv}", "i"], ["u"]),
    NotificationClosed: signal("u", "u"),
    ActionInvoked: signal("u", "s"),
  })

  async send(props: {
    summary: string
    body?: string
    actions?: Array<[label: string, callback: () => void]>
    imagePath?: string
  }): Promise<void> {
    const actions = (props.actions ?? []).flatMap(([label], i) => [`${i}`, label])

    const [notificationId] = await call(this.#interface, "Notify", [
      "Gnofi",
      0,
      "org.gnome.Shell.Extensions-symbolic",
      props.summary,
      props.body ?? "",
      actions,
      props.imagePath ? { "image-path": new GLib.Variant("s", props.imagePath) } : {},
      0,
    ])

    return new Promise((resolve) => {
      const done = () => {
        handlers.map((dispose) => dispose())
        resolve()
      }

      const handlers = [
        signalSubscribe(this.#interface, "NotificationClosed", (id) => {
          if (id === notificationId) {
            done()
          }
        }),
        signalSubscribe(this.#interface, "ActionInvoked", (id, key) => {
          if (id === notificationId) {
            props.actions?.at(parseInt(key))?.[1]()
            done()
          }
        }),
      ]
    })
  }
}
