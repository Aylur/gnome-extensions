import { usePrefs } from "#/prefs/index"
import {
  AppPickerSchema,
  ExternalPickerSchema,
  SearchPickerSchema,
  type PickerSchema,
} from "#/schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { For } from "gnim"
import AddCommandDialog from "./AddCommandDialog"
import AddExternalPickerDialog from "./AddExternalPickerDialog"
import AddPickerButton from "./AddPickerButton"
import AddSearchProviderDialog from "./AddSearchProviderDialog"
import PickerRow from "./PickerRow"

export default function CommandsGroup() {
  const { gettext: t, settings, openDialog } = usePrefs()
  const { commands, setCommands } = settings

  function change() {
    setCommands(Object.fromEntries(commands().map((s) => [s.id, s])))
  }

  function remove({ id }: PickerSchema) {
    setCommands(
      Object.fromEntries(
        commands()
          .filter((p) => p.id !== id)
          .map((p) => [p.id, p]),
      ),
    )
  }

  function swap(a: PickerSchema, b: PickerSchema) {
    setCommands(
      Object.fromEntries(
        commands().map((schema) => [
          schema.id === a.id ? b.id : schema.id === b.id ? a.id : schema.id,
          schema.id === a.id ? b : schema.id === b.id ? a : schema,
        ]),
      ),
    )
  }

  function add(picker: PickerSchema) {
    setCommands(
      Object.fromEntries(
        commands()
          .concat([picker])
          .map((s) => [s.id, s]),
      ),
    )
  }

  async function addProvider() {
    const command = await openDialog(AddCommandDialog)
    if (!command) return

    const provider = await openDialog(AddSearchProviderDialog)
    if (!provider) return

    add(SearchPickerSchema.create({ ...provider, ...command }))
  }

  async function addExternal() {
    const command = await openDialog(AddCommandDialog)
    if (!command) return

    const external = await openDialog(AddExternalPickerDialog)
    if (!external) return

    add(ExternalPickerSchema.create({ ...command, ...external }))
  }

  async function addAppPicker() {
    const command = await openDialog(AddCommandDialog)
    if (!command) return

    add(AppPickerSchema.create(command))
  }

  return (
    <Adw.PreferencesGroup title={t("Commands")}>
      <Adw.Bin slot="header-suffix">
        <AddPickerButton
          pickerList={commands}
          onAddProvider={addProvider}
          onAddExternal={addExternal}
          onAddAppPicker={addAppPicker}
        />
      </Adw.Bin>
      <For each={commands}>
        {(schema) => (
          <PickerRow
            command
            schema={schema}
            onChange={change}
            onRemove={() => remove(schema)}
            onSwap={swap}
            swappable={commands.as((c) => c.length > 1)}
          />
        )}
      </For>
      <Adw.PreferencesRow sensitive={false} visible={commands.as((c) => c.length === 0)}>
        <Gtk.Label
          marginTop={14}
          marginBottom={14}
          css="font-weight:bold;"
          halign={Gtk.Align.CENTER}
          label={t("No commands added yet")}
        />
      </Adw.PreferencesRow>
    </Adw.PreferencesGroup>
  )
}
