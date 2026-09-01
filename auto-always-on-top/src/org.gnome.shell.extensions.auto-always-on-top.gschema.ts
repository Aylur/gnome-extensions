import { defineSchemaList, Schema, gettext as t } from "gnim/schema"
import { uuid, "settings-schema" as id } from "../metadata.json"

export const extensionSchema = new Schema(id)
  .key("whitelist-mode", "b", {
    default: false,
    summary: t("Whether the filter list should behave as a whitelist or blacklist"),
  })
  .key("whitelist", "as", {
    default: [],
    summary: t("List of whitelisted items"),
  })
  .key("blacklist", "as", {
    default: [],
    summary: t("List of blacklisted items"),
  })

const schemaList = /* @__PURE__ */ defineSchemaList({
  gettextDomain: uuid,
  schemas: [extensionSchema],
})

export default schemaList
