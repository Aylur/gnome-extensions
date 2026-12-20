import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import { main } from "./src/extension"

export default class AutoAlwaysOnTop extends Extension {
  dispose?: () => void

  enable(): void {
    this.dispose = main(this)
  }

  disable(): void {
    this.dispose?.()
    delete this.dispose
  }
}
