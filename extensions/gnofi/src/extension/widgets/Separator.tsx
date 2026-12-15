import St from "gi://St"
import Clutter from "gi://Clutter"
import type { MaybeAccessor } from "gnim"

export default function Separator(props: {
  style?: MaybeAccessor<string>
  visible?: MaybeAccessor<boolean>
}) {
  return (
    <St.Bin
      xExpand
      style={props.style}
      visible={props.visible}
      showOnSetParent={typeof props.visible === "undefined"}
      styleClass="popup-separator-menu-item"
      yAlign={Clutter.ActorAlign.CENTER}
    >
      <St.Widget xExpand styleClass="popup-separator-menu-item-separator" />
    </St.Bin>
  )
}
