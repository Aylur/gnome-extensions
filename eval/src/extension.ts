import Eval from "./Eval"

export default class EvalExtension {
  eval: Eval | null = null

  enable() {
    this.eval = new Eval()
    this.eval.serve()
  }

  disable() {
    this.eval?.stop()
    this.eval = null
  }
}
