import { createListItemFactory } from "@gnim-js/gtk4/listItemFactory"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import { computed, newObject, type MaybeAccessor } from "gnim"
import type { IconList } from "./iconList"
import { style } from "@gnim-js/gtk4"

export default function IconGrid(props: {
  model: MaybeAccessor<IconList>
  onActivated?(icon: Gio.Icon): void
  onSelected?(icon: Gio.Icon): void
}) {
  const model = newObject(Gtk.SingleSelection, {
    model: props.model,
    autoselect: false,
    onSelectionChanged() {
      if (model.selectedItem instanceof Gio.Icon) {
        props.onSelected?.(model.selectedItem)
      }
    },
  })

  function onActivate() {
    if (model.selectedItem instanceof Gio.Icon) {
      props.onActivated?.(model.selectedItem)
    }
  }

  return (
    <Gtk.GridView
      class={style({
        "border-spacing": "4px",
        "padding": "8px",
        "& child": {
          "margin": 0,
          "padding": 0,
          "& image": {
            margin: "6px",
          },
          "&:hover": {
            background: "alpha(currentColor, 0.07)",
          },
          "&:active": {
            background: "alpha(currentColor, 0.16)",
          },
          "&:selected": {
            background: "alpha(currentColor, 0.1)",
          },
        },
      })}
      model={model}
      singleClickActivate
      onActivate={onActivate}
      factory={createListItemFactory<Gio.Icon>((item) => (
        <Gtk.Image pixelSize={50} gicon={computed(() => item()?.get_item() ?? null)} />
      ))}
    />
  )
}
