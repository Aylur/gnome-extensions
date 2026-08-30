import { useExtension } from "#extension/index"
import Clutter from "gi://Clutter"
import type GObject from "gi://GObject"
import St from "gi://St"
import { effect } from "gnim"
import { register, signal, type Annotations } from "gnim/gobject"
import * as Main from "resource:///org/gnome/shell/ui/main.js"
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js"
import * as PopupMenu from "resource:///org/gnome/shell/ui/popupMenu.js"

interface PanelButtonProps extends GObject.ConstructorProps<St.Widget> {
  id: string
  panelposition: number
  index: number
  alignment: number
  name: string
}

@register({ GTypeName: "GnofiPanelButtonPopupContent" })
class PanelButtonPopupContent extends St.Bin {}

@register({ GTypeName: "GnofiPanelButton" })
export default class PanelButton extends PanelMenu.Button {
  static PopupContent = PanelButtonPopupContent

  declare $signals: PanelMenu.Button.SignalSignatures &
    Annotations<PanelButton, "primaryClicked" | "secondaryClicked">

  @signal({ default: false })
  primaryClicked(): boolean {
    return false
  }

  @signal({ default: false })
  secondaryClicked(): boolean {
    return false
  }

  constructor({
    id,
    panelposition = 2,
    index = 0,
    alignment = 0.5,
    name = "",
    ...props
  }: Partial<PanelButtonProps>) {
    super(alignment, name, false)
    Object.assign(this, props)

    const { gettext: t } = useExtension()
    if (!id) throw Error(t("PanelButton is required to have an 'id'"))

    const pos = ["left", "center", "right"] as const

    if (this._clickGesture instanceof Clutter.Action) {
      this.remove_action(this._clickGesture)
    }

    effect(() => {
      Main.panel.addToStatusArea(id, this, index, pos[panelposition])
    })
  }

  override add_child(child: Clutter.Actor): void {
    if (
      this.menu instanceof PopupMenu.PopupMenu &&
      child instanceof PopupMenu.PopupBaseMenuItem
    ) {
      this.menu.addMenuItem(child)
    } else if (
      this.menu instanceof PopupMenu.PopupMenu &&
      child instanceof PanelButton.PopupContent
    ) {
      this.menu.box.add_child(child)
    } else {
      super.add_child(child)
    }
  }

  override vfunc_event(event: Clutter.Event): boolean {
    if (event.type() === Clutter.EventType.BUTTON_PRESS) {
      if (event.get_button() === Clutter.BUTTON_PRIMARY && this.primaryClicked()) {
        return Clutter.EVENT_STOP
      }
      if (event.get_button() === Clutter.BUTTON_SECONDARY && this.secondaryClicked()) {
        return Clutter.EVENT_STOP
      }
    }
    return false
  }
}
