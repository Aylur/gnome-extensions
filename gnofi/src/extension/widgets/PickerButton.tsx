import St from "gi://St"
import Clutter from "gi://Clutter"
import Gio from "gi://Gio"
import { computed, prop, With, type GnimNode, type MaybeAccessor } from "gnim"
import { LabelLayout } from "#/schema"
import { useExtension } from "#/extension/index"

export default function PickerButton(props: {
  onClick: () => void | boolean
  xExpand?: MaybeAccessor<boolean>
  yExpand?: MaybeAccessor<boolean>
  icon?: MaybeAccessor<Gio.Icon | null>
  iconName?: MaybeAccessor<string>
  name?: MaybeAccessor<string>
  description?: MaybeAccessor<string | null>
  iconSize?: MaybeAccessor<number>
  padding?: MaybeAccessor<number | number[]>
  labelLayout?: MaybeAccessor<LabelLayout>
  vertical?: MaybeAccessor<boolean>
  children?: GnimNode
}) {
  const { gnofi } = useExtension()
  const name = prop(props.name ?? "")
  const gicon = prop(props.icon ?? null)
  const iconName = prop(props.iconName)
  const description = prop(props.description, "")
  const iconSize = prop(props.iconSize ?? 12)
  const padding = prop(props.padding ?? 5)
  const labelLayout = prop(props.labelLayout ?? LabelLayout.BOTH)
  const vertical = prop(props.vertical ?? false)
  const icon = computed(() => [gicon(), iconName()] as const)

  return (
    <St.Button
      xExpand={props.xExpand ?? true}
      yExpand={props.yExpand ?? true}
      canFocus
      styleClass="gnofi-picker-button popup-menu-item"
      onKeyPressEvent={(_, event) =>
        gnofi.issueKey({
          focusedEntry: false,
          key: event.get_key_symbol(),
          ctrl: event.has_control_modifier(),
          shift: event.has_shift_modifier(),
        })
      }
      onKeyFocusIn={(self) => self.add_style_pseudo_class("selected")}
      onKeyFocusOut={(self) => self.remove_style_pseudo_class("selected")}
      onClicked={props.onClick}
      onButtonPressEvent={() => props.onClick?.() ?? false}
      style={padding.as((p) =>
        Array.isArray(p)
          ? `padding: ${p.map((p) => `${p}px`).join(" ")}`
          : `padding:${p}px`,
      )}
    >
      <St.BoxLayout
        xExpand
        orientation={vertical.as(
          (v) => Clutter.Orientation[v ? "VERTICAL" : "HORIZONTAL"],
        )}
      >
        <St.Bin>
          <With value={icon}>
            {([gicon, iconName]) =>
              (gicon || iconName) && (
                <St.Icon
                  xAlign={Clutter.ActorAlign.CENTER}
                  xExpand={labelLayout.as((l) => l === LabelLayout.NONE)}
                  iconSize={iconSize}
                  style="margin-right:0.2em"
                  {...{
                    ...(gicon && { gicon }),
                    ...(iconName && { iconName }),
                  }}
                />
              )
            }
          </With>
        </St.Bin>
        {props.children}
        <With value={labelLayout}>
          {(layout) => (
            <St.BoxLayout
              showOnSetParent={false}
              visible={computed(() => !!(name() || description()))}
              xExpand
              xAlign={vertical.as((v) =>
                v ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
              )}
              yAlign={Clutter.ActorAlign.CENTER}
              orientation={
                layout !== LabelLayout.BOTH_INLINE
                  ? Clutter.Orientation.VERTICAL
                  : Clutter.Orientation.HORIZONTAL
              }
            >
              {(layout === LabelLayout.BOTH_INLINE ||
                layout === LabelLayout.BOTH ||
                layout === LabelLayout.NAME) && (
                <St.Label
                  xExpand
                  xAlign={vertical.as((v) =>
                    v ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
                  )}
                  text={name}
                  style="font-weight:bold"
                />
              )}
              {(layout === LabelLayout.BOTH_INLINE ||
                layout === LabelLayout.BOTH ||
                layout === LabelLayout.DESCRIPTION) && (
                <St.Label
                  showOnSetParent={false}
                  visible={description.as(Boolean)}
                  xExpand
                  xAlign={vertical.as((v) =>
                    v ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
                  )}
                  text={description}
                  opacity={170}
                  style={layout === LabelLayout.BOTH_INLINE ? "margin-left: 8px" : ""}
                />
              )}
            </St.BoxLayout>
          )}
        </With>
      </St.BoxLayout>
    </St.Button>
  )
}
