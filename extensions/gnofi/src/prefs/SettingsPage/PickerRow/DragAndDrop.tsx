import { usePrefs } from "#/prefs"
import Adw from "gi://Adw"
import Gdk from "gi://Gdk"
import GObject from "gi://GObject"
import Gtk from "gi://Gtk"
import {
  createRoot,
  getScope,
  prop,
  render,
  With,
  type GnimNode,
  type MaybeAccessor,
} from "gnim"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GConstructor = abstract new (...args: any[]) => GObject.Object

type DraggableProps<T extends GConstructor> = {
  type: T & { readonly $gtype: GObject.GType }
  enable?: MaybeAccessor<boolean>
  children: (widget: Gtk.Widget) => GnimNode
  onPrepare: (widget: Gtk.Widget) => InstanceType<T>
  onDrop: (value: InstanceType<T>) => boolean | void
}

export default function DragAndDrop<T extends GConstructor>({
  type: Type,
  enable,
  onPrepare,
  children: onDragBegin,
  onDrop,
}: DraggableProps<T>) {
  let dragX: number
  let dragY: number
  let cleanup: null | (() => void)

  const { renderer } = usePrefs()
  const scope = getScope()
  const isEnabled = prop(enable, false)

  return (
    <With value={isEnabled}>
      {(enabled) =>
        enabled && (
          <>
            <Gtk.DragSource
              actions={Gdk.DragAction.COPY}
              onPrepare={({ widget }, x, y) => {
                dragX = x
                dragY = y
                return Gdk.ContentProvider.new_for_value(
                  new GObject.Value(Type.$gtype, onPrepare(widget!)),
                )
              }}
              onDragBegin={({ widget }, drag: Gdk.Drag) => {
                drag.set_hotspot(dragX, dragY)

                let child: Gtk.Widget

                cleanup?.()
                cleanup = createRoot(
                  () =>
                    render(renderer, () => (
                      <Adw.Bin ref={(ref) => (child = ref)}>
                        {onDragBegin(widget!)}
                      </Adw.Bin>
                    )),
                  scope,
                )

                Gtk.DragIcon.get_for_drag(drag).child = child!
              }}
            />
            <Gtk.DropTarget
              construct={() => Gtk.DropTarget.new(Type.$gtype, Gdk.DragAction.COPY)}
              onDrop={(_, value) => {
                return !!onDrop(value as InstanceType<T>)
              }}
            />
          </>
        )
      }
    </With>
  )
}
