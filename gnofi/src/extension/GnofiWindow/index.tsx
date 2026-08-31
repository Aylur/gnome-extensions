import { useExtension } from "#extension/index"
import Modal from "#extension/widgets/Modal"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, computed, connectSignal, createState, effect } from "gnim"
import Controls from "./Controls"
import View from "./View"

export default function GnofiWindow() {
  let modal: Modal
  let entry: St.Entry

  const { gettext: t, gnofi, settings } = useExtension()
  const text = bind(gnofi, "text")
  const activePicker = bind(gnofi, "active-picker")
  const [entryFocused, setEntryFocused] = createState(false)
  const { windowWidth, windowMarginTop, focusableEntry, commands, commandLeader } =
    settings

  const hintText = computed(() => {
    const { hint } = activePicker()
    const { length } = Object.entries(commands())
    const leader = commandLeader()
    return length === 0
      ? t("Start typing to search...")
      : hint || t(`Type '%s' for list of commands`).format(leader)
  })

  function onKeyPress(event: Clutter.Event) {
    return gnofi.issueKey({
      focusedEntry: entry.clutterText.has_key_focus(),
      ctrl: event.has_control_modifier(),
      shift: event.has_shift_modifier(),
      key: event.get_key_symbol(),
    })
  }

  connectSignal(gnofi, "focus", (target) => {
    if (!gnofi.isOpen) return

    if (target === "entry") {
      entry.grab_key_focus()
      modal.keyFocus = entry
    } else {
      modal.focus(target)
    }
  })

  effect(() => {
    entry.clutterText.text = text()
  })

  effect(() => {
    entry.xExpand = true

    connectSignal(entry.clutterText, "notify::text", () => void (gnofi.text = entry.text))
    connectSignal(entry.clutterText, "key-focus-in", () => setEntryFocused(true))
    connectSignal(entry.clutterText, "key-focus-out", () => setEntryFocused(false))
    connectSignal(entry.clutterText, "key-press-event", onKeyPress)
  })

  connectSignal(gnofi, "open", () => {
    modal.open()
    gnofi.focus("entry")
  })

  connectSignal(gnofi, "close", () => {
    modal.close()
  })

  return (
    <Modal
      ref={(self) => (modal = self)}
      onHide={() => (gnofi.close(), (gnofi.text = ""))}
      onKeyPressEvent={(_, event) => onKeyPress(event)}
      styleClass="popup-menu"
    >
      <St.BoxLayout
        styleClass="popup-menu-content gnofi-picker-content"
        reactive
        onButtonPressEvent={() => true} // avoid closing modal
        vertical
        style={windowMarginTop.as((m) => `margin-top: ${m}px`)}
        width={windowWidth}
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
          <St.Entry
            ref={(self) => (entry = self)}
            styleClass="gnofi-picker-entry"
            canFocus={focusableEntry}
            hintText={hintText}
            xExpand
          />
          <Controls />
        </St.BoxLayout>
        <View />
      </St.BoxLayout>
    </Modal>
  )
}
