import { useExtension } from "#/extension/index"
import St from "gi://St"
import { bind, For } from "gnim"
import PickerView from "./PickerView"
import { usePickers } from "./Context"

export default function CommandPickersView() {
  const { gnofi } = useExtension()
  const { commands } = usePickers()

  const activePicker = bind(gnofi, "active-picker")

  return (
    <For each={commands}>
      {(pair) => (
        <St.Bin
          xExpand
          showOnSetParent={false}
          visible={activePicker.as((p) => p === pair.picker)}
        >
          <PickerView {...pair} />
        </St.Bin>
      )}
    </For>
  )
}
