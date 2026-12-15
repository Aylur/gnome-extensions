import { createDBusInterface, method } from "gnim/dbus"

export const NAME = "org.gnome.Shell.Extensions"
export const OBJECT_PATH = "/org/gnome/Shell/Extensions/GnomeEval"

export const Eval = createDBusInterface(`${NAME}.GnomeEval`, {
  Eval: method(
    [{ name: "code-expression", type: "s" }],
    [{ name: "return-value", type: "s" }],
  ),
  RunModule: method(
    [{ name: "file", type: "s" }],
    [{ name: "default-export", type: "s" }],
  ),
})
