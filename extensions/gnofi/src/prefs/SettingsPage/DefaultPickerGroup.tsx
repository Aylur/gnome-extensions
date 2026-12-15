import { usePrefs } from "#/prefs/index"
import {
  AppPickerSchema,
  ExternalPickerSchema,
  SearchPickerSchema,
  type PickerSchema,
} from "#/schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { computed, For } from "gnim"
import AddExternalPickerDialog from "./AddExternalPickerDialog"
import AddPickerButton from "./AddPickerButton"
import AddSearchProviderDialog, { type Provider } from "./AddSearchProviderDialog"
import PickerRow from "./PickerRow"

export default function DefaultPickerGroup() {
  const { settings, gettext: t, openDialog } = usePrefs()
  const { searchPickers, commands, setSearchPickers } = settings
  const isOverriden = computed(() => commands().some(({ id }) => id === "default"))

  function swap(a: PickerSchema, b: PickerSchema) {
    const aIndex = searchPickers().findIndex((p) => p === a)
    const bIndex = searchPickers().findIndex((p) => p === b)
    setSearchPickers(
      searchPickers().map((p, i) => (i === aIndex ? b : i === bIndex ? a : p)),
    )
  }

  function change() {
    setSearchPickers(searchPickers())
  }

  function remove({ id }: PickerSchema) {
    setSearchPickers(searchPickers().filter((s) => s.id !== id))
  }

  function add(schema: PickerSchema) {
    setSearchPickers(searchPickers().concat([schema]))
  }

  async function addProvider() {
    const provider = await openDialog<Provider | null>((props) =>
      AddSearchProviderDialog({
        ...props,
        filter({ busName, objectPath, desktopId }) {
          return !searchPickers().some(
            (p) =>
              p instanceof SearchPickerSchema &&
              p.busName === busName &&
              p.objectPath === objectPath &&
              p.desktopId === desktopId,
          )
        },
      }),
    )
    if (provider) add(SearchPickerSchema.create(provider))
  }

  async function addExternal() {
    const external = await openDialog(AddExternalPickerDialog)
    if (external) add(ExternalPickerSchema.create(external))
  }

  async function addAppPicker() {
    add(AppPickerSchema.create({ name: t("Search applications") }))
  }

  return (
    <Adw.PreferencesGroup
      title={t("Default Picker")}
      sensitive={isOverriden.as((x) => !x)}
      description={isOverriden.as((o) =>
        o ? t("Default picker is overriden by a custom command") : "",
      )}
    >
      <Adw.Bin slot="header-suffix">
        <AddPickerButton
          pickerList={searchPickers}
          onAddProvider={addProvider}
          onAddExternal={addExternal}
          onAddAppPicker={addAppPicker}
        />
      </Adw.Bin>
      <For each={searchPickers}>
        {(schema) => (
          <PickerRow
            schema={schema}
            swappable={searchPickers.as((s) => s.length > 1)}
            onSwap={swap}
            onChange={change}
            onRemove={() => remove(schema)}
            removable={computed(
              () => searchPickers().length > 1 || !(schema instanceof AppPickerSchema),
            )}
          />
        )}
      </For>

      <Adw.PreferencesRow
        sensitive={false}
        visible={searchPickers.as((l) => l.length === 0)}
      >
        <Gtk.Label
          marginTop={14}
          marginBottom={14}
          css="font-weight:bold;"
          halign={Gtk.Align.CENTER}
          label={t("There are no pickers set")}
        />
      </Adw.PreferencesRow>
    </Adw.PreferencesGroup>
  )
}
