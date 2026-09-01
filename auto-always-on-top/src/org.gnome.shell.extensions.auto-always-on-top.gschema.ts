import { defineSchemaList, Schema } from "gnim/schema"
import { uuid, "settings-schema" as id } from "../metadata.json"

export const extensionSchema = new Schema(id)
  .key("whitelist-mode", "b", {
    default: false,
    summary: "Whether the filter list should behave as a whitelist or blacklist",
  })
  .key("whitelist", "as", {
    default: [],
    summary: "List of whitelisted items",
  })
  .key("blacklist", "as", {
    default: [],
    summary: "List of blacklisted items",
  })

const schemaList = /* @__PURE__ */ defineSchemaList({
  gettextDomain: uuid,
  schemas: [extensionSchema],
})

export default schemaList
