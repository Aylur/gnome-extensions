import { useExtension } from "#/extension/index"
import Clutter from "gi://Clutter"
import Gio from "gi://Gio"
import GLib from "gi://GLib"
import St from "gi://St"
import { bind, computed, effect, With } from "gnim"
import PanelButton from "./widgets/PanelButton"

export default function GnofiPanelButton() {
  const { extension, gnofi, settings } = useExtension()
  const { panelButton } = settings

  const visible = computed(() => panelButton()[0])
  const position = computed(() => panelButton()[1])
  const index = computed(() => panelButton()[2])
  const icon = computed(() => panelButton()[3])
  const label = computed(() => panelButton()[4])

  const gicon = computed(() =>
    GLib.file_test(icon(), GLib.FileTest.EXISTS)
      ? Gio.FileIcon.new(Gio.File.new_for_path(icon()))
      : Gio.Icon.new_for_string(icon() || "system-search-symbolic"),
  )

  const buttonProps = computed(() => [visible(), position(), index()] as const)
  const contentProps = computed(() => [icon(), gicon(), label()] as const)
  const isOpen = bind(gnofi, "is-open")

  return (
    <With value={buttonProps}>
      {([visible, position, index]) => {
        if (!visible) return null
        let button: PanelButton

        effect(() => {
          if (isOpen()) {
            button.add_style_pseudo_class("active")
          } else {
            button.remove_style_pseudo_class("active")
          }
        })

        return (
          <PanelButton
            ref={(self) => (button = self)}
            id={extension.uuid}
            panelposition={position}
            index={index}
            name="Gnofi"
            onPrimaryClicked={() => (gnofi.open(""), Clutter.EVENT_STOP)}
            onSecondaryClicked={() => (gnofi.open(""), Clutter.EVENT_STOP)}
          >
            <St.Bin>
              <With value={contentProps}>
                {([icon, gicon, label]) => (
                  <St.BoxLayout
                    yAlign={Clutter.ActorAlign.CENTER}
                    style="padding: 0 2px;"
                  >
                    {icon && (
                      <St.Icon
                        yAlign={Clutter.ActorAlign.CENTER}
                        iconSize={16}
                        gicon={gicon}
                        style={label ? "margin-right: .2em;" : ""}
                      />
                    )}
                    {label && (
                      <St.Label
                        yAlign={Clutter.ActorAlign.CENTER}
                        text={label}
                        opacity={228}
                      />
                    )}
                  </St.BoxLayout>
                )}
              </With>
            </St.Bin>
          </PanelButton>
        )
      }}
    </With>
  )
}
