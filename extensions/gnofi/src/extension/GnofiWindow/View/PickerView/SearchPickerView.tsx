import St from "gi://St"
import Clutter from "gi://Clutter"
import { osdWindowManager } from "resource:///org/gnome/shell/ui/main.js"
import { SearchPicker } from "#/gnofi"
import { LabelLayout, SearchPickerSchema } from "#/schema"
import { useExtension } from "#/extension/index"
import { type Accessed, bind, For } from "gnim"
import PickerButton from "#/extension/widgets/PickerButton"
import Separator from "#/extension/widgets/Separator"
import Grid from "#/extension/widgets/Grid"

export default function SearchPickerView(props: {
  picker: SearchPicker
  schema: SearchPickerSchema
}) {
  const { picker, schema } = props
  const { gettext: t, gnofi } = useExtension()

  const name = picker.app?.get_name() || ""
  const result = bind(picker, "result")
  const surplus = bind(picker, "result-surplus")
  const margin = bind(schema, "margin")
  const gap = bind(schema, "gap")

  function activate(item: Accessed<typeof result>[number]) {
    if (item.clipboardText) {
      St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, item.clipboardText)
    }

    if (schema.copyOnly) {
      const monitor = global.display.get_current_monitor()
      const icon = item.gicon ?? null

      // OsdWindowManager.show changed signature in GNOME 49
      if (osdWindowManager.showOne) {
        osdWindowManager.showOne(monitor, icon, item.name)
      } else {
        osdWindowManager.show(monitor, icon, item.name)
      }
    } else {
      item.activate(gnofi.query)
    }

    gnofi.close()
  }

  return (
    <St.BoxLayout
      xExpand
      orientation={Clutter.Orientation.VERTICAL}
      showOnSetParent={false}
      visible={result.as((r) => r.length > 0)}
      style={margin.as(
        ([t = 2, r = 2, b = 2, l = 2]) => `margin:${t}px ${r}px ${b}px ${l}px`,
      )}
    >
      <St.BoxLayout xExpand style={gap.as((m) => `margin-bottom:${m}px`)}>
        <PickerButton
          xExpand={false}
          icon={picker.app?.get_icon()}
          iconSize={18}
          onClick={() => void picker.activate(gnofi.query)}
          padding={[4, 8]}
          name={surplus.as((s) => (s > 0 ? t("%s  %d more").format(name, s) : name))}
          labelLayout={LabelLayout.NAME}
        />
        <Separator style="margin-left: 8px" />
      </St.BoxLayout>
      <Grid
        xExpand
        rowHomogeneous
        columnHomogeneous
        breakpoint={bind(schema, "breakpoint")}
        rowSpacing={gap}
        columnSpacing={gap}
        orientation={bind(schema, "verticalGrid").as(
          (v) => Clutter.Orientation[v ? "VERTICAL" : "HORIZONTAL"],
        )}
      >
        <For each={result}>
          {(item) => (
            <PickerButton
              icon={item.gicon}
              name={item.name}
              description={item.description}
              iconSize={bind(schema, "iconsize")}
              padding={bind(schema, "padding")}
              labelLayout={bind(schema, "label")}
              vertical={bind(schema, "verticalButton")}
              onClick={() => activate(item)}
            />
          )}
        </For>
      </Grid>
    </St.BoxLayout>
  )
}
