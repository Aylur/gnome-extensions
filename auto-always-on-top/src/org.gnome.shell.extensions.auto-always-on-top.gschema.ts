import { defineSchemaList, Schema } from "gnim/schema"

const ID = "org.gnome.shell.extensions.auto-always-on-top"

export const extensionSchema = new Schema(ID)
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

export default defineSchemaList([extensionSchema])
