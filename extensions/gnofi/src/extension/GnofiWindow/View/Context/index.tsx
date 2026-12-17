import { useExtension } from "#/extension/index"
import { AppPickerSchema, ExternalPickerSchema, SearchPickerSchema } from "#/schema"
import {
  type Accessor,
  createContext,
  createState,
  effect,
  For,
  getContext,
  type GnimNode,
  Portal,
  render,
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
  const { settings, gnofi, renderer } = useExtension()
  const [commands, setCommands] = createState<Array<PickerSchemaPair>>([])
  const [defaultPickers, setDefaultPickers] = createState<Array<PickerSchemaPair>>([])

  effect(() => {
    gnofi.builtinDefaultPicker.searchDelay = settings.searchDelay()
  })

  render(renderer, () => (
    <Gnofi construct={gnofi} commandLeader={settings.commandLeader}>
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
