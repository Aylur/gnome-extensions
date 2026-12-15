import { useExtension } from "#/extension/index"
import Grid from "#/extension/widgets/Grid"
import PickerButton from "#/extension/widgets/PickerButton"
import Separator from "#/extension/widgets/Separator"
import { AppPickerSchema } from "#/schema"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, computed, For } from "gnim"
import { AppPicker } from "../Context/AppPicker"

export default function AppPickerView(props: {
  picker: AppPicker
  schema: AppPickerSchema
}) {
  const { picker, schema } = props
  const { gnofi } = useExtension()

  const limit = bind(schema, "limit")
  const pickerResult = bind(picker, "result")

  const result = computed(() =>
    pickerResult()
      .filter((app) => !app.get_nodisplay())
      .slice(0, limit()),
  )

  return (
    <St.BoxLayout xExpand orientation={Clutter.Orientation.VERTICAL}>
      <Separator visible={result.as((r) => r.length > 0)} />
      <Grid
        xExpand
        rowHomogeneous
        columnHomogeneous
        breakpoint={bind(schema, "breakpoint")}
        rowSpacing={bind(schema, "gap")}
        columnSpacing={bind(schema, "gap")}
        style={bind(schema, "margin").as(
          ([t = 2, r = 2, b = 2, l = 2]) => `margin:${t}px ${r}px ${b}px ${l}px`,
        )}
        orientation={bind(schema, "verticalGrid").as(
          (v) => Clutter.Orientation[v ? "VERTICAL" : "HORIZONTAL"],
        )}
      >
        <For each={result}>
          {(app) => (
            <PickerButton
              icon={app.get_icon()}
              name={app.get_name()}
              description={app.get_description()}
              iconSize={bind(schema, "iconsize")}
              padding={bind(schema, "padding")}
              labelLayout={bind(schema, "label")}
              vertical={bind(schema, "verticalButton")}
              onClick={() => (app.launch([], null), gnofi.close())}
            />
          )}
        </For>
      </Grid>
    </St.BoxLayout>
  )
}
