import { Extension } from "resource:///org/gnome/shell/extensions/extension.js"
import { main } from "./src/extension"

export default class AutoAlwaysOnTop extends Extension {
  enable = () => (this.disable = main(this))
}
