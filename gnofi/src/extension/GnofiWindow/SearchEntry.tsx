import { useExtension } from "#/extension/index"
import Clutter from "gi://Clutter"
import St from "gi://St"
import { bind, computed, connectSignal, effect, Portal } from "gnim"

export default function SearchEntry(props: {
  ref(self: St.Entry): void
  onFocus(): void
  onBlur(): void
}) {
  let entry: St.Entry
  let controller: Clutter.KeyController

  // >= Clutter 18  (GNOME 50)
  const hasKeyController = "KeyController" in Clutter

  const { settings, gnofi, gettext: t } = useExtension()
  const activePicker = bind(gnofi, "active-picker")
  const mode = bind(gnofi, "mode")
  const input = bind(gnofi, "input")
  const query = bind(gnofi, "query")

  const hidesCommand = computed(() => mode() === "command" && !settings.visibleCommand())
  const text = computed(() => (hidesCommand() ? query() : input()))

  const hintText = computed(() => {
    const { hint } = activePicker()
    const { length } = Object.entries(settings.commands())
    const leader = settings.commandLeader()
    return length === 0
      ? t("Start typing to search...")
      : hint || t(`Type '%s' for list of commands`).format(leader)
  })

  function onKeyPress(controller: Clutter.KeyController) {
    const [, key] = controller.get_key()
    const [, modifiers] = controller.get_state()
    return gnofi.issueKey({
      focusedEntry: entry.clutterText.has_key_focus(),
      ctrl: (modifiers & Clutter.ModifierType.CONTROL_MASK) !== 0,
      shift: (modifiers & Clutter.ModifierType.SHIFT_MASK) !== 0,
      key,
    })
  }

  function onEdit() {
    const value = entry.text
    if (value === text()) return

    if (hidesCommand()) {
      gnofi.query = value
    } else {
      gnofi.input = value
    }
  }

  effect(() => {
    entry.xExpand = true

    connectSignal(entry.clutterText, "notify::text", onEdit)
    connectSignal(entry.clutterText, "key-focus-in", props.onFocus)
    connectSignal(entry.clutterText, "key-focus-out", props.onBlur)

    if (hasKeyController) {
      entry.add_action_full("gnofi-keys", Clutter.EventPhase.CAPTURE, controller)
    } else {
      connectSignal(entry.clutterText, "key-press-event", (event) =>
        gnofi.issueKey({
          focusedEntry: entry.clutterText.has_key_focus(),
          ctrl: event.has_control_modifier(),
          shift: event.has_shift_modifier(),
          key: event.get_key_symbol(),
        }),
      )
    }
  })

  return (
    <St.Entry
      ref={(self) => props.ref((entry = self))}
      styleClass="gnofi-picker-entry"
      canFocus={settings.focusableEntry}
      hintText={hintText}
      text={text}
      xExpand
    >
      {hasKeyController && (
        <Portal>
          <Clutter.KeyController
            ref={(self) => (controller = self)}
            onKeyPress={onKeyPress}
          />
        </Portal>
      )}
    </St.Entry>
  )
}
