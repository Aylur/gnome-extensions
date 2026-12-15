import { useExtension } from "#/extension/index"
import Separator from "#/extension/widgets/Separator"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, computed, For } from "gnim"
import { usePickers } from "./Context"
import PickerView from "./PickerView"

export default function DefaultPickerView() {
  const { gettext: t, gnofi } = useExtension()
  const { defaultPickers } = usePickers()

  const activePicker = bind(gnofi, "active-picker")
  const isActive = computed(() => activePicker() === gnofi.builtinDefaultPicker)
  const result = bind(gnofi.builtinDefaultPicker, "result")
  const searching = bind(gnofi.builtinDefaultPicker, "searching")

  return (
    <St.BoxLayout
      xExpand
      showOnSetParent={false}
      visible={isActive}
      orientation={Clutter.Orientation.VERTICAL}
    >
      <St.BoxLayout
        xExpand
        orientation={Clutter.Orientation.VERTICAL}
        showOnSetParent={false}
        visible={result.as((r) => r.length === 0)}
      >
        <Separator />
        <St.Label
          xExpand
          xAlign={Clutter.ActorAlign.CENTER}
          styleClass="gnofi-no-match-label"
          text={searching.as((s) => (s ? t("Searching...") : t("No match found")))}
        />
      </St.BoxLayout>
      <St.BoxLayout
        xExpand
        orientation={Clutter.Orientation.VERTICAL}
        showOnSetParent={false}
        visible={result.as((r) => r.length > 0)}
      >
        <For each={defaultPickers}>{(pair) => <PickerView {...pair} />}</For>
      </St.BoxLayout>
    </St.BoxLayout>
  )
}
