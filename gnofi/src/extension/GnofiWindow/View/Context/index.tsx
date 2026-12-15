import { useExtension } from "#/extension/index"
import { AppPickerSchema, ExternalPickerSchema, SearchPickerSchema } from "#/schema"
import { render } from "@gnim-js/gnome-shell"
import {
  type Accessor,
  createContext,
  createState,
  effect,
  For,
  getContext,
  type GnimNode,
  Portal,
} from "gnim"
import { Gnofi, SearchPicker } from "#/gnofi"
import { AppPicker } from "./AppPicker"
import { ExternalPicker } from "./ExternalPicker"
import Picker from "./Picker"

export type PickerSchemaPair =
  | { schema: ExternalPickerSchema; picker: ExternalPicker }
  | { schema: AppPickerSchema; picker: AppPicker }
  | { schema: SearchPickerSchema; picker: SearchPicker }

type PickerSchemaMapContext = {
  commands: Accessor<Array<PickerSchemaPair>>
  defaultPickers: Accessor<Array<PickerSchemaPair>>
}

const PickerSchemaMapContext = createContext<PickerSchemaMapContext | null>(null)

export function usePickers() {
  const ctx = getContext(PickerSchemaMapContext)
  if (!ctx) throw Error("missing PickerSchemaMapContext")
  return ctx
}

export function Context(props: { children: GnimNode }) {
  const { settings, gnofi } = useExtension()
  const [commands, setCommands] = createState<Array<PickerSchemaPair>>([])
  const [defaultPickers, setDefaultPickers] = createState<Array<PickerSchemaPair>>([])

  effect(() => {
    gnofi.builtinDefaultPicker.searchDelay = settings.searchDelay()
  })

  // TODO: Gnim should export its reactive map impl from <For>
  // so that its possible to iterate over accessors outside of JSX
  render(() => (
    <Gnofi
      construct={gnofi}
      visibleCommand={settings.visibleCommand}
      commandLeader={settings.commandLeader}
    >
      <Portal mount={gnofi.builtinDefaultPicker}>
        <For each={settings.searchPickers}>
          {(schema) => (
            <Picker
              schema={schema}
              ref={(pair) => {
                setDefaultPickers((prev) =>
                  pair ? [...prev, pair] : prev.filter((item) => item.schema !== schema),
                )
              }}
            />
          )}
        </For>
      </Portal>
      <For each={settings.commands}>
        {(schema) => (
          <Picker
            schema={schema}
            ref={(pair) => {
              setCommands((prev) =>
                pair ? [...prev, pair] : prev.filter((item) => item.schema !== schema),
              )
            }}
          />
        )}
      </For>
    </Gnofi>
  ))

  return (
    <PickerSchemaMapContext value={{ commands, defaultPickers }}>
      {props.children}
    </PickerSchemaMapContext>
  )
}
