import { useExtension } from "#/extension/index"
import PickerButton from "#/extension/widgets/PickerButton"
import Separator from "#/extension/widgets/Separator"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, computed, For } from "gnim"

export default function HelpPickerView() {
  const { gettext: t, gnofi } = useExtension()

  const leader = bind(gnofi, "command-leader")
  const activePicker = bind(gnofi, "active-picker")
  const isActive = computed(() => activePicker() === gnofi.builtinHelpPicker)
  const pickers = bind(gnofi.builtinHelpPicker, "result").as((pickers) =>
    pickers.filter((p) => p !== gnofi.dockPicker && p !== gnofi.defaultPicker),
  )

  return (
    <St.BoxLayout
      xExpand
      orientation={Clutter.Orientation.VERTICAL}
      showOnSetParent={false}
      visible={isActive}
      styleClass="gnofi-help-box"
    >
      <Separator />
      <St.Label
        xExpand
        xAlign={Clutter.ActorAlign.CENTER}
        styleClass="gnofi-no-match-label"
        showOnSetParent={false}
        visible={pickers.as((ps) => ps.length === 0)}
        text={t("No commands have been set yet")}
      />
      <St.BoxLayout
        xExpand
        orientation={Clutter.Orientation.VERTICAL}
        showOnSetParent={false}
        visible={pickers.as((ps) => ps.length > 0)}
      >
        <For each={pickers}>
          {(picker) => (
            <PickerButton
              padding={[5, 10]}
              onClick={() =>
                void (gnofi.text = `${gnofi.commandLeader}${picker.command} `)
              }
            >
              <St.BoxLayout xExpand>
                <St.Icon
                  iconSize={20}
                  iconName={bind(picker, "icon")}
                  style="margin-right:8px;"
                />
                <St.Label
                  style="font-weight:bold;"
                  text={computed(() => `${leader()}${bind(picker, "command")()}`)}
                />
                <St.Label
                  xExpand
                  xAlign={Clutter.ActorAlign.END}
                  text={bind(picker, "description")}
                  opacity={200}
                />
              </St.BoxLayout>
            </PickerButton>
          )}
        </For>
      </St.BoxLayout>
    </St.BoxLayout>
  )
}
