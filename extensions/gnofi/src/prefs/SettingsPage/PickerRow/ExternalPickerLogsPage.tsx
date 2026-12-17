import { GNOFI_OBJECT_PATH, GnofiLogger, GNOME_DOMAIN } from "#/dbus"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import { copyToClipboard } from "#/prefs/utils"
import type { ExternalPickerSchema } from "#/schema"
import Adw from "gi://Adw"
import GLib from "gi://GLib"
import type GObject from "gi://GObject"
import Gtk from "gi://Gtk"
import {
  computed,
  connectSignal,
  createState,
  effect,
  For,
  setChildren,
  type Buildable,
} from "gnim"
import { register } from "gnim/gobject"

@register
class LogsBox extends Gtk.Box implements Buildable {
  // logs are only appended, so we can skip the work <For> would do otherwise
  // to diff the list of previous and next children
  [setChildren](children: GObject.Object[], prev: GObject.Object[]) {
    const last = children.at(-1)
    if (last instanceof Gtk.Widget) {
      this.append(last)
    }
    if (children.length === 0) {
      for (const child of prev) {
        if (child instanceof Gtk.Widget) {
          this.remove(child)
        }
      }
    }
    return true
  }
}

type Log = {
  log: string
  level: GLib.LogLevelFlags
  timestamp: number
}

function timestampString(unix: number) {
  return GLib.DateTime.new_from_unix_local(unix)!.format("%H:%M:%S.%f")!.slice(0, -3)
}

function levelClass(level: GLib.LogLevelFlags) {
  const { LEVEL_MESSAGE, LEVEL_WARNING, LEVEL_ERROR } = GLib.LogLevelFlags
  if ((level & LEVEL_MESSAGE) === LEVEL_MESSAGE) return "accent"
  if ((level & LEVEL_WARNING) === LEVEL_WARNING) return "warning"
  if ((level & LEVEL_ERROR) === LEVEL_ERROR) return "error"
}

interface Props extends DialogProps<void> {
  schema: ExternalPickerSchema
}

export default function ExternalPickerLogsPage({ ref, resolve, schema }: Props) {
  let scrolledwindow: Gtk.ScrolledWindow

  const { gettext: t, toast, logger, settings } = usePrefs()
  const [logs, setLogs] = createState<Log[]>([])
  const isEmpty = computed(() => logs().length === 0)
  const fullText = new Array<string>()
  const proxy = new GnofiLogger.Proxy({
    name: GNOME_DOMAIN,
    objectPath: GNOFI_OBJECT_PATH,
  })

  function clearLocal() {
    setLogs([])
    fullText.length = 0
  }

  function clear() {
    clearLocal()
    proxy.Clear(schema.id).catch(logger.error)
  }

  function scrollToBottom() {
    scrolledwindow.vadjustment.value =
      scrolledwindow.vadjustment.upper - scrolledwindow.vadjustment.pageSize
  }

  function append(log: Log) {
    if (log) {
      setLogs((prev) => [...prev, log])
      fullText.push(`${log.timestamp} ${log.log}`)
      scrollToBottom()
    }
  }

  function copy() {
    copyToClipboard(fullText.join("\n"))
    toast(t("Copied logs to clipboard"))
  }

  connectSignal(proxy, "cleared", (key) => {
    if (key === schema.id) clearLocal()
  })

  connectSignal(proxy, "log", (id, log, level, timestamp) => {
    if (id === schema.id) append({ log, level, timestamp })
  })

  async function init() {
    await proxy.initAsync()

    const [logs] = await proxy.GetLogs(schema.id).catch((error) => {
      logger.error(error)
      return [[]]
    })

    for (const [log, level, timestamp] of logs) {
      append({ log, level, timestamp })
    }

    scrollToBottom()
  }

  effect(() => {
    void init()
  })

  return (
    <Adw.NavigationPage ref={ref} onHidden={() => resolve()}>
      <Adw.ToolbarView>
        <Adw.HeaderBar slot="top">
          <Adw.WindowTitle slot="title" title={schema.name} />
          <Gtk.Button slot="end" visible={isEmpty.as((e) => !e)} onClicked={copy}>
            <Adw.ButtonContent iconName="edit-copy-symbolic" label={t("Copy")} />
          </Gtk.Button>
          <Gtk.Button slot="end" visible={isEmpty.as((e) => !e)} onClicked={clear}>
            <Adw.ButtonContent iconName="user-trash-symbolic" label={t("Clear")} />
          </Gtk.Button>
        </Adw.HeaderBar>
        <Gtk.Box marginBottom={16} marginStart={16} marginEnd={16}>
          <Adw.StatusPage
            hexpand
            visible={isEmpty}
            iconName="utilities-terminal-symbolic"
            title={t("Empty logs")}
            description={settings.saveLogsInMemory.as((b) =>
              b
                ? t("This picker has not yet logged anything.")
                : t("There is no logs recorded yet."),
            )}
          />
          <Gtk.ScrolledWindow
            visible={isEmpty.as((e) => !e)}
            ref={(ref) => (scrolledwindow = ref)}
            hexpand
            vexpand
          >
            <LogsBox orientation={Gtk.Orientation.VERTICAL} spacing={2} class="view">
              <For each={logs}>
                {({ log, level, timestamp }) => (
                  <Gtk.Box spacing={4}>
                    <Gtk.Label
                      class={levelClass(level)}
                      label={timestampString(timestamp)}
                    />
                    <Gtk.Label label={log} selectable />
                  </Gtk.Box>
                )}
              </For>
            </LogsBox>
          </Gtk.ScrolledWindow>
        </Gtk.Box>
      </Adw.ToolbarView>
    </Adw.NavigationPage>
  )
}
