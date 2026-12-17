import { defineSchemaList, Schema, gettext as t } from "gnim/schema"
import { uuid } from "../metadata.json"

export const createExtensionSettings = () =>
  new Schema("org.gnome.shell.extensions.auto-always-on-top")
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
  schemas: [/* @__PURE__ */ createExtensionSettings()],
})

export default schemaList
