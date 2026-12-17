import { main } from "#/extension"
import { GnomeRenderer } from "@gnim-js/gnome-shell"
import { render } from "gnim"
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"

export default class GnofiExtension extends Extension {
  override enable(): void {
    const renderer = new GnomeRenderer()
    this.disable = render(renderer, () => main(this, renderer))
  }
}
