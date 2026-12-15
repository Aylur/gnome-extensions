import Gio from "gi://Gio"
import GLib from "gi://GLib"
import { Eval, OBJECT_PATH } from "./Eval"

export default class EvalExtension {
  private service: InstanceType<typeof Eval.Service> | null = null

  enable() {
    const modulesLoaded = new Set<string>()

    this.service = new Eval.Service(() => ({
      async RunModule(file) {
        if (!GLib.path_is_absolute(file)) {
          throw Error("file has to be an absolute path")
        }
        if (modulesLoaded.has(file)) {
          throw Error("module has been already loaded")
        }

        const mod = await import(`file://${file}`)

        if ("default" in mod && typeof mod.default === "function") {
          const out = mod.default()
          if (out instanceof Promise) {
            return [`${await out}`]
          } else {
            return [out]
          }
        }

        return ["undefined"]
      },
      async Eval(code) {
        const fn = Function(`return (async function() {
          ${code.includes(";") ? code : `return ${code};`}
        })`)

        const res = await (fn() as () => Promise<unknown>)()
        return [`${res}`]
      },
    }))

    this.service.export(Gio.DBus.session, OBJECT_PATH)
  }

  disable() {
    this.service?.unexport()
    this.service = null
  }
}
