import EntryRow from "#prefs/components/EntryRow"
import type { DialogProps } from "#prefs/dialog"
import { usePrefs } from "#prefs/index"
import { useToggleGroup } from "#prefs/utils"
import { ExternalPickerSchema } from "#schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { computed, createState } from "gnim"

type SchemaProps = Pick<ExternalPickerSchema, "type" | "name" | "executable">

export default function AddExternalPickerDialog({
  ref,
  resolve,
}: DialogProps<SchemaProps | null>) {
  const { gettext: t } = usePrefs()

  const [type, setType] = createState<ExternalPickerSchema["type"]>("persistent")
  const [name, setName] = createState("")
  const [exe, setExe] = createState("")

  const [nameMissing, setNameMissing] = createState(false)
  const [exeMissing, setExeMissing] = createState(false)

  const isValid = computed(() => name() !== "" && exe() !== "")

  function save() {
    if (isValid()) {
      resolve({
        type: type(),
        name: name(),
        executable: exe(),
      })
      return
    }

    setNameMissing(name() === "")
    setExeMissing(exe() === "")
  }

  return (
    <Adw.Dialog
      ref={ref}
      onCloseAttempt={() => resolve(null)}
      contentWidth={400}
      title={t("Add new IPC Picker")}
    >
      <Adw.ToolbarView>
        <Adw.HeaderBar slot="top">
          <Gtk.Button
            class="suggested-action"
            tooltipText={isValid.as((v) => (v ? "" : t("Fill in the form")))}
            sensitive={isValid}
            onClicked={save}
          >
            {t("Save")}
          </Gtk.Button>
        </Adw.HeaderBar>
        <Adw.PreferencesGroup marginEnd={12} marginStart={12} marginBottom={12}>
          <Adw.ActionRow title={t("Type")}>
            <Gtk.Box valign={Gtk.Align.CENTER} spacing={4}>
              <Gtk.Button
                onClicked={() => setType("transient")}
                ref={useToggleGroup(type.as((t) => t === "transient"))}
              >
                {t("Transient")}
              </Gtk.Button>
              <Gtk.Button
                onClicked={() => setType("persistent")}
                ref={useToggleGroup(type.as((t) => t === "persistent"))}
              >
                {t("Persistent")}
              </Gtk.Button>
            </Gtk.Box>
          </Adw.ActionRow>
          <EntryRow
            title={nameMissing.as((m) => (m ? t("Name is required") : t("Display Name")))}
            state={nameMissing.as((m) => (m ? "error" : "none"))}
            explanation={t(
              "This property is only used for displaying purposes and has no runtime effect.",
            )}
            onNotifyText={({ text }) => {
              setName(text)
              setNameMissing(false)
            }}
            onEntryActivated={save}
          />
          <EntryRow
            title={exeMissing.as((m) =>
              m ? t("Executable is required") : t("Executable"),
            )}
            state={exeMissing.as((m) => (m ? "error" : "none"))}
            explanation={t(
              'If you need a shell environment to run the command - for example, if you need to use environment variables - make sure to use a shell:\n<b><tt>bash -c "your-command $var"</tt></b>',
            )}
            onNotifyText={({ text }) => {
              setExe(text)
              setExeMissing(false)
            }}
            onEntryActivated={save}
          />
        </Adw.PreferencesGroup>
      </Adw.ToolbarView>
    </Adw.Dialog>
  )
}
