import Gio from "gi://Gio"
import GLib from "gi://GLib"
import { onCleanup } from "gnim"
import {
  createDBusInterface,
  createServiceClass,
  method,
  type ProxyProps,
  signal,
} from "gnim/dbus"

const GNOME_DOMAIN = "org.gnome.Shell.Extensions.Gnofi"
const GNOFI_OBJECT_PATH = "/org/gnome/Shell/Extensions/Gnofi"
const GNOFI_DOMAIN = "org.gnome.Shell.Extensions.Gnofi"

export function useGnofiBusName(onFail: () => void) {
  const id = Gio.bus_own_name_on_connection(
    Gio.DBus.session,
    GNOFI_DOMAIN,
    Gio.BusNameOwnerFlags.NONE,
    null,
    onFail,
  )

  onCleanup(() => Gio.bus_unown_name(id))
}

type Service = InstanceType<ReturnType<typeof createServiceClass>>
export function useExportServiceObjects(services: Array<Service>) {
  for (const service of services) {
    service.export(Gio.DBus.session, GNOFI_OBJECT_PATH)
  }

  onCleanup(() => {
    for (const service of services) {
      service.unexport()
    }
  })
}

export const gnofiProxyProps: ProxyProps = {
  name: GNOME_DOMAIN,
  objectPath: GNOFI_OBJECT_PATH,
}

export const GnofiExtension = createDBusInterface(`${GNOFI_DOMAIN}.Extension`, {
  Open: method({ name: "text", type: "s" }),
  SendTipMessage: method(),
})

export const GnofiLogger = createDBusInterface(`${GNOFI_DOMAIN}.Logger`, {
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

const GnomeExtensions = createDBusInterface(`org.gnome.Shell.Extensions`, {
  ExtensionStateChanged: signal(
    { name: "uuid", type: "s" },
    { name: "state", type: "a{sv}" },
  ),
  ExtensionStatusChanged: signal(
    { name: "uuid", type: "s" },
    { name: "state", type: "i" },
    { name: "error", type: "s" },
  ),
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

export function proxyGnomeExtensions() {
  return GnomeExtensions.proxy({
    name: "org.gnome.Shell",
    objectPath: "/org/gnome/Shell",
  })
}

const Notifications = createDBusInterface("org.freedesktop.Notifications", {
  Notify: method(["s", "u", "s", "s", "s", "as", "a{sv}", "i"], ["u"]),
  NotificationClosed: signal("u", "u"),
  ActionInvoked: signal("u", "s"),
  ActivationToken: signal("u", "s"),
})

export async function sendNotification(props: {
  summary: string
  body?: string
  actions?: Array<[label: string, callback: () => void]>
  imagePath?: string
}): Promise<void> {
  const actions = (props.actions ?? []).flatMap(([label], i) => [`${i}`, label])

  const proxy = await Notifications.proxy()
  const [notificationId] = await proxy.Notify(
    "Gnofi",
    0,
    "org.gnome.Shell.Extensions-symbolic",
    props.summary,
    props.body ?? "",
    actions,
    props.imagePath ? { "image-path": new GLib.Variant("s", props.imagePath) } : {},
    0,
  )

  return new Promise((resolve) => {
    const done = () => {
      handlers.map((id) => proxy.disconnect(id))
      resolve()
    }

    const handlers = [
      proxy.connect("notification-closed", (_, id) => {
        if (id === notificationId) {
          done()
        }
      }),
      proxy.connect("action-invoked", (_, id, key) => {
        if (id === notificationId) {
          props.actions?.at(parseInt(key))?.[1]()
          done()
        }
      }),
    ]
  })
}
