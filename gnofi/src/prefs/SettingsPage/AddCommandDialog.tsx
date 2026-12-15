import EntryRow from "#/prefs/components/EntryRow"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { computed, createState, Portal } from "gnim"

type State = "none" | "warning" | "error"

export default function AddCommandDialog({
  ref,
  resolve,
}: DialogProps<{ name: string; id: string } | null>) {
  const { gettext: t, settings } = usePrefs()

  const [command, setCommand] = createState("")
  const [commandState, setCommandState] = createState<State>("none")
  const [description, setDiscription] = createState("")
  const title = computed(() => {
    switch (commandState()) {
      case "none":
        return t("Command")
      case "warning":
        return t("Command is already in use")
      case "error":
        return t("Command is required")
    }
  })

  function save() {
    if (settings.commands().some((c) => c.id === command())) {
      setCommandState("error")
    } else if (command()) {
      resolve({ name: description(), id: command() })
    } else {
      setCommandState("error")
    }
  }

  return (
    <Portal>
      <Adw.Dialog
        ref={ref}
        title={t("New Command")}
        onCloseAttempt={() => resolve(null)}
        widthRequest={400}
      >
        <Adw.ToolbarView>
          <Adw.HeaderBar slot="top">
            <Gtk.Button
              class="suggested-action"
              tooltipText={command.as((c) => (c ? "" : t("Command is required")))}
              sensitive={command.as(Boolean)}
              onClicked={save}
            >
              {t("Add")}
            </Gtk.Button>
          </Adw.HeaderBar>
          <Adw.PreferencesGroup marginEnd={12} marginStart={12} marginBottom={12}>
            <EntryRow
              title={title}
              state={commandState}
              explanation={t("The command used to invoke this provider")}
              onEntryActivated={save}
              onNotifyText={({ text }) => {
                setCommand(text)
                setCommandState("none")
              }}
            />
            <EntryRow
              title={t("Description")}
              explanation={t("Optional description shown in the picker command list")}
              onNotifyText={({ text }) => setDiscription(text)}
              onEntryActivated={save}
            />
          </Adw.PreferencesGroup>
        </Adw.ToolbarView>
      </Adw.Dialog>
    </Portal>
  )
}
