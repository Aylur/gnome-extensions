import { render } from "@gnim-js/gnome-shell"
import Clutter from "gi://Clutter"
import GObject from "gi://GObject"
import St from "gi://St"
import { bind, type Buildable, connectSignal, setChildren } from "gnim"
import { ParamFlags, ParamSpec, property, register } from "gnim/gobject"

export function chunks<T>(size: number, arr: T[]): T[][] {
  const result = [] as T[][]
  for (let i = 0; i < arr.length; i += size) {
    const chunk = arr.slice(i, i + size)
    result.push(chunk)
  }
  return result
}

interface GridProps {
  "orientation": Clutter.Orientation
  "column-homogeneous": boolean
  "column-spacing": number
  "row-homogeneous": boolean
  "row-spacing": number
  "breakpoint": number
}

const Orientation = (name: string, flags: ParamFlags) =>
  ParamSpec.enum(name, "", "", flags, Clutter.Orientation, Clutter.Orientation.HORIZONTAL)

@register({ GTypeName: "GnofiGridPadding" })
class GridPadding extends St.Widget {
  constructor() {
    super({ xExpand: true, yExpand: true })
  }
}

@register({ GTypeName: "GnofiGrid" })
export default class Grid extends St.Widget implements Buildable {
  declare $readableProperties: St.Widget.ReadableProperties & GridProps
  declare $writableProperties: St.Widget.WritableProperties & GridProps

  @property(Orientation) orientation: Clutter.Orientation
  @property columnHomogeneous: boolean
  @property columnSpacing: number
  @property rowHomogeneous: boolean
  @property rowSpacing: number
  @property breakpoint: number

  declare private grid: Clutter.GridLayout

  private reorder(actors = this.get_children()) {
    for (const child of this.get_children()) {
      this.remove_child(child)
      if (child instanceof GridPadding) {
        child.destroy()
      }
    }

    const grid = chunks(this.breakpoint, actors)
    const last = grid.at(-1)

    if (this.orientation === Clutter.Orientation.HORIZONTAL && last) {
      while (last.length < this.breakpoint) {
        last.push(new GridPadding())
      }
    }

    grid.map((line, i) => {
      line.map((child, j) => {
        if (this.orientation === Clutter.Orientation.HORIZONTAL) {
          this.grid.attach(child, j, i, 1, 1)
        } else {
          this.grid.attach(child, i, j, 1, 1)
        }
      })
    })
  }

  [setChildren](children: GObject.Object[]): boolean {
    if (children.every((ch) => ch instanceof Clutter.Actor)) {
      this.reorder(children)
      return true
    }
    return false
  }

  constructor({
    columnHomogeneous = false,
    columnSpacing = 0,
    orientation = Clutter.Orientation.HORIZONTAL,
    rowHomogeneous = false,
    rowSpacing = 0,
    breakpoint = 10,
    ...props
  }: Partial<GObject.ConstructorProps<Grid>> = {}) {
    super(props)

    this.columnHomogeneous = columnHomogeneous
    this.columnSpacing = columnSpacing
    this.orientation = orientation
    this.rowHomogeneous = rowHomogeneous
    this.rowSpacing = rowSpacing
    this.breakpoint = breakpoint

    render(this.render.bind(this), this)
  }

  private render(this: Grid) {
    const reorder = () => this.reorder()
    connectSignal(this, "notify::breakpoint", reorder)
    connectSignal(this, "notify::orientation", reorder)

    return (
      <Clutter.GridLayout
        ref={(self) => (this.grid = self)}
        columnHomogeneous={bind(this as Grid, "column-homogeneous")}
        columnSpacing={bind(this as Grid, "column-spacing")}
        orientation={bind(this as Grid, "orientation")}
        rowHomogeneous={bind(this as Grid, "row-homogeneous")}
        rowSpacing={bind(this as Grid, "row-spacing")}
      />
    )
  }
}
