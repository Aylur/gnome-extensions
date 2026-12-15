import { useExtension } from "#/extension/index"
import { SearchPicker } from "#/gnofi"
import type { PickerSchemaPair } from "../Context"
import { AppPicker } from "../Context/AppPicker"
import AppPickerView from "./AppPickerView"
import { ExternalPicker } from "../Context/ExternalPicker"
import { AppPickerSchema, ExternalPickerSchema, SearchPickerSchema } from "#/schema"
import SearchPickerView from "./SearchPickerView"
import ExternalPickerView from "./ExternalPickerView"

export default function PickerView({ picker, schema }: PickerSchemaPair) {
  const { logger } = useExtension()

  if (picker instanceof AppPicker && schema instanceof AppPickerSchema) {
    return <AppPickerView picker={picker} schema={schema} />
  }

  if (picker instanceof SearchPicker && schema instanceof SearchPickerSchema) {
    return <SearchPickerView picker={picker} schema={schema} />
  }

  if (picker instanceof ExternalPicker && schema instanceof ExternalPickerSchema) {
    return <ExternalPickerView picker={picker} schema={schema} />
  }

  logger.error(Error("unknown picker type"))
  return <></>
}
