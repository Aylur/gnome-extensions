import { useExtension } from "#/extension/index"
import Modal from "#/extension/widgets/Modal"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, connectSignal, createState } from "gnim"
import Controls from "./Controls"
import SearchEntry from "./SearchEntry"
import View from "./View"

export default function GnofiWindow() {
  let modal: Modal
  let entry: St.Entry

  const { gnofi, settings } = useExtension()
  const activePicker = bind(gnofi, "active-picker")
  const [entryFocused, setEntryFocused] = createState(false)

  function onKeyPress(event: Clutter.Event) {
    return gnofi.issueKey({
      focusedEntry: entry.clutterText.has_key_focus(),
      ctrl: event.has_control_modifier(),
      shift: event.has_shift_modifier(),
      key: event.get_key_symbol(),
    })
  }

  connectSignal(gnofi, "focus-entry", () => {
    if (!gnofi.isOpen) return
    entry.grab_key_focus()
    modal.keyFocus = entry
  })

  connectSignal(gnofi, "move-focus", (direction) => {
    if (!gnofi.isOpen) return
    modal.focus(direction)
  })

  connectSignal(gnofi, "open", () => {
    modal.open()
    gnofi.focusEntry()
  })

  connectSignal(gnofi, "close", () => {
    modal.close()
  })

  return (
    <Modal
      ref={(self) => (modal = self)}
      onHide={() => (gnofi.close(), gnofi.reset())}
      onKeyPressEvent={(_, event) => onKeyPress(event)}
      styleClass="popup-menu"
    >
      <St.BoxLayout
        styleClass="popup-menu-content gnofi-picker-content"
        reactive
        onButtonPressEvent={() => true} // avoid closing modal
        orientation={Clutter.Orientation.VERTICAL}
        style={settings.windowMarginTop.as((m) => `margin-top: ${m}px`)}
        width={settings.windowWidth}
        yExpand
        xExpand
        yAlign={Clutter.ActorAlign.START}
        xAlign={Clutter.ActorAlign.CENTER}
      >
        <St.BoxLayout xExpand styleClass="gnofi-entry-box">
          <St.Icon
            styleClass="gnofi-picker-icon"
            iconSize={20}
            iconName={activePicker.as((p) => p.icon || "system-search-symbolic")}
            pseudoClass={entryFocused.as((f) => (f ? "focus" : ""))}
          />
          <SearchEntry
            ref={(self) => (entry = self)}
            onFocus={() => setEntryFocused(true)}
            onBlur={() => setEntryFocused(false)}
          />
          <Controls />
        </St.BoxLayout>
        <View />
      </St.BoxLayout>
    </Modal>
  )
}
