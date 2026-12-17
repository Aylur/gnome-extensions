import { type Annotations, property, register } from "gnim/gobject"
import { Picker } from "./Picker"
import { SearchProvider } from "./SearchProviderProxy"
import { useExtension } from "#/extension"
import type { Console } from "console"

export namespace SearchPicker {
  type Props = Picker.Props & Annotations<SearchPicker, "maxItems">

  export type ReadableProps = Props &
    Picker.ReadableProps<SearchProvider.Item> &
    Annotations<SearchPicker, "resultSurplus">

  export type WritableProps = Props & Picker.WritableProps

  export interface ConstructorProps extends Picker.ConstructorProps {
    maxItems?: number
    provider: SearchProvider.Props
  }
}

@register
export class SearchPicker extends Picker<SearchProvider.Item> {
  declare $readableProperties: SearchPicker.ReadableProps
  declare $writableProperties: SearchPicker.WritableProps
  declare $constructOnlyProperties: SearchPicker.ConstructorProps

  #logger: Console

  @property(Number) maxItems

  @property(Number) get resultSurplus() {
    return this._resultSurplus
  }

  get app() {
    return this.proxy.appInfo
  }

  private readonly proxy: SearchProvider
  private _resultSurplus = 0
  private searchId = 0

  constructor({ provider, maxItems = 6, ...props }: SearchPicker.ConstructorProps) {
    super(props)
    const { logger } = useExtension()
    this.#logger = logger
    this.proxy = new SearchProvider(provider, logger)
    this.maxItems = maxItems
  }

  override clear(): void {
    this.searchId++
    super.clear()
    this.result = []
    this._resultSurplus = 0
  }

  override async search(text: string): Promise<void> {
    super.search(text)
    const id = ++this.searchId
    try {
      const [surplus, res] = await this.proxy.search(text, this.maxItems)
      if (id !== this.searchId) return
      this._resultSurplus = surplus
      this.result = res
      this.notify("result-surplus")
    } catch (error) {
      this.#logger.error(error)
    }
  }

  override async activate(text: string): Promise<void> {
    super.activate(text)
    const [item] = this.result

    try {
      if (item) {
        await item.activate(text)
      } else {
        await this.proxy.launch(text)
      }
    } catch (error) {
      this.#logger.error(error)
    }
  }
}
