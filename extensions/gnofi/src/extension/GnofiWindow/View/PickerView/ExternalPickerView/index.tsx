import Grid from "#/extension/widgets/Grid"
import Separator from "#/extension/widgets/Separator"
import { ExternalPickerSchema } from "#/schema"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, For } from "gnim"
import { ExternalPicker } from "../../Context/ExternalPicker"
import { renderItem } from "./result"

type Margin = [number, number, number, number]

function isMargins(m: unknown): m is Margin {
  return Array.isArray(m) && m.length === 4 && m.every((n) => typeof n === "number")
}

export default function ExternalPickerView(props: {
  picker: ExternalPicker
  schema: ExternalPickerSchema
}) {
  const { picker } = props
  const result = bind(picker, "result")
  const settings = bind(picker, "settings")

  // TODO: warn on invalid props

  const vertical = settings.as((s) =>
    typeof s.vertical === "boolean" ? s.vertical : false,
  )
  const breakpoint = settings.as((s) =>
    typeof s.breakpoint === "number" ? s.breakpoint : 1,
  )

  const gap = settings.as((s) => (typeof s.gap === "number" ? s.gap : 0))
  const margin = settings.as((s) =>
    isMargins(s.margin) ? s.margin : ([0, 0, 0, 0] as const),
  )

  const homogeneous = settings.as((s) =>
    typeof s.homogeneous === "boolean" ? s.homogeneous : true,
  )

  return (
    <St.BoxLayout
      xExpand
      orientation={Clutter.Orientation.VERTICAL}
      showOnSetParent={false}
      visible={result.as((r) => r.length > 0)}
    >
      <Separator />
      <Grid
        xExpand
        rowHomogeneous={homogeneous}
        columnHomogeneous={homogeneous}
        breakpoint={breakpoint}
        rowSpacing={gap}
        columnSpacing={gap}
        style={margin.as(([t, r, b, l]) => `margin:${t}px ${r}px ${b}px ${l}px`)}
        orientation={vertical.as(
          (v) => Clutter.Orientation[v ? "VERTICAL" : "HORIZONTAL"],
        )}
      >
        <For each={result}>{(item) => renderItem({ result: item, picker })}</For>
      </Grid>
    </St.BoxLayout>
  )
}
