import { useExtension } from "#/extension"
import Clutter from "gi://Clutter"
import type GObject from "gi://GObject"
import St from "gi://St"
import { connectSignal, onCleanup, render } from "gnim"
import { property, register, signal } from "gnim/gobject"
import { MonitorConstraint } from "resource:///org/gnome/shell/ui/layout.js"
import { layoutManager } from "resource:///org/gnome/shell/ui/main.js"

const OPEN_AND_CLOSE_TIME = 100

@register
export default class Modal extends St.Widget {
  declare $signals: St.Widget.SignalSignatures & {
    opened: Modal["opened"]
  }

  declare $readableProperties: St.Widget.ReadableProperties & {
    "is-open": boolean
  }

  declare $writableProperties: St.Widget.WritableProperties & {
    "is-open": boolean
  }

  @signal([]) opened() {}

  @property(Boolean) get isOpen() {
    return this.visible
  }

  set isOpen(open: boolean) {
    if (open) this.open()
    else this.close()
  }

  private grab?: Clutter.Grab
  private monitorConstraint!: MonitorConstraint

  private focusActor?: Clutter.Actor
  private focusId?: number
  private focusDestroyId?: number

  set keyFocus(focus: Clutter.Actor) {
    if (this.focusId && this.focusActor && this.focusDestroyId) {
      this.focusActor.disconnect(this.focusId)
      this.focusActor.disconnect(this.focusDestroyId)
    }

    const focusId = (this.focusId = focus.connect("event", (_, event) => {
      ;(this as Modal).emit("event", event)
      return Clutter.EVENT_PROPAGATE
    }))

    const focusDestroyId = (this.focusDestroyId = focus.connect("destroy", () => {
      focus.disconnect(focusId)
      focus.disconnect(focusDestroyId)
      delete this.focusActor
    }))

    this.focusActor = focus
  }

  focus(target: "forward" | "backward" | "up" | "down" | "left" | "right") {
    const direction =
      target === "forward" || target === "backward"
        ? (`TAB_${target.toUpperCase()}` as const)
        : target.toUpperCase()

    this.navigate_focus(global.stage.keyFocus, St.DirectionType[direction], true)
    this.keyFocus = global.stage.keyFocus!
  }

  open() {
    if (this.visible) return Promise.resolve(false)
    this.grab = global.stage.grab(this)

    this.monitorConstraint.index = global.display.get_current_monitor()
    this.opacity = 0
    this.visible = true

    this.ease({
      opacity: 255,
      duration: OPEN_AND_CLOSE_TIME,
      mode: Clutter.AnimationMode.EASE_OUT_QUAD,
      onComplete: () => (this as Modal).emit("opened"),
    })
  }

  close() {
    if (!this.visible) return
    this.grab?.dismiss()
    delete this.grab

    this.ease({
      opacity: 0,
      duration: OPEN_AND_CLOSE_TIME,
      mode: Clutter.AnimationMode.EASE_OUT_QUAD,
      onComplete: () => this.hide(),
    })
  }

  constructor({ visible = false, ...props }: Partial<GObject.ConstructorProps<Modal>>) {
    super({ ...props, visible, offscreenRedirect: Clutter.OffscreenRedirect.ALWAYS })
    layoutManager.modalDialogGroup.add_child(this)
    const { renderer } = useExtension()
    render(renderer, this.render.bind(this), this)
  }

  private render(this: Modal) {
    connectSignal(this, "key-press-event", (event) => {
      if (event.get_key_symbol() === Clutter.KEY_Escape) {
        this.close()
        return true
      }
      return false
    })

    onCleanup(() => {
      this.grab?.dismiss()
      delete this.grab

      if (this.focusActor && this.focusId && this.focusDestroyId) {
        this.focusActor.disconnect(this.focusId)
        this.focusActor.disconnect(this.focusDestroyId)
        delete this.focusActor
      }
    })

    return (
      <>
        <Clutter.BinLayout />
        <Clutter.BindConstraint
          source={global.stage}
          coordinate={Clutter.BindCoordinate.ALL}
        />
        <MonitorConstraint ref={(m) => (this.monitorConstraint = m)} />
        <St.Widget
          xExpand
          yExpand
          reactive
          onButtonPressEvent={() => ((this.visible = false), true)}
        />
      </>
    )
  }
}
