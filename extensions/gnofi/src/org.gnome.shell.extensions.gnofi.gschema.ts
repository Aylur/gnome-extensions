import { defineSchemaList, Schema, gettext as t } from "gnim/schema"
import { uuid } from "../metadata.json"

export const createExtensionSchema = () =>
  new Schema("org.gnome.shell.extensions.gnofi")
    .key("window-hotkey", "as", {
      default: [],
      summary: t("Hotkey that opens the picker window"),
    })
    .key("window-margin-top", "u", {
      default: 200,
      summary: t("Space between picker window and the top of the screen"),
    })
    .key("window-width", "u", {
      default: 500,
      summary: t("Width of the picker window"),
    })
    .key("close-overview", "b", {
      default: false,
      summary: t("Also close Overview when closing the picker window"),
    })
    .key("replace-overview-search", "b", {
      default: true,
      summary: t(
        "Hides the search entry in overview and opens the picker window instead when attempting to search",
      ),
    })
    .key("open-at-startup", "b", {
      default: false,
      summary: t("Open the picker window on login"),
    })
    .key("focusable-entry", "b", {
      default: false,
      summary: t("Whether the search entry can be focused via keyboard navigation"),
    })
    .key("visible-command", "b", {
      default: false,
      summary: t("Whether the current command is visible"),
    })
    .key("command-leader", "s", {
      default: ":",
      summary: t("The command leader that switches to command mode"),
    })
    .key("search-delay", "u", {
      default: 100,
      summary: t("Debounce delay of the default search picker"),
    })
    .key("panel-button", "(buiss)", {
      default: [true, 0, 0, "open-menu-symbolic", ""],
      summary: t("Panel button settings: visibility, position, icon, label."),
    })
    .key("save-logs-in-memory", "b", {
      default: false,
      description: t(
        "Saves logs in memory so that its persistent between preference dialog openings. Also helps debugging tremendously, since start up error logs are visible this way.",
      ),
    })
    .key("show-hidden-options", "b", {
      default: false,
    })
    // TODO: consider using relocatable schemas
    .key("commands", "a{sa{sv}}", {
      default: {},
      summary: t("List of pickers assigned as commands"),
    })
    // TODO: consider using relocatable schemas
    .key("search-pickers", "aa{sv}", {
      default: [],
      summary: t("List of pickers assigned to the default search"),
    })
    .key("preferences-page", "s", {
      default: "about",
    })
    .key("initial-notification", "b", {
      default: true,
    })

const schemaList = /* @__PURE__ */ defineSchemaList({
  gettextDomain: uuid,
  schemas: [/* @__PURE__ */ createExtensionSchema()],
})

export default schemaList
