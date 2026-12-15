import { usePrefs } from "#/prefs/index"
import { traverseWidgetTree } from "#/prefs/utils"
import { style } from "@gnim-js/gtk4"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { type Accessed, computed } from "gnim"
import IconPickerDialog from "./IconPickerDialog"

export default function PanelButtonGroup() {
  const { window, settings, gettext: t, openDialog, logger } = usePrefs()
  type Opts = Accessed<typeof opts>

  const opts = computed(() => {
    const [visible, position, index, icon, label] = settings.panelButton()
    return { visible, position, index, icon, label }
  })

  function set<K extends keyof Opts>(key: K, value: Opts[K]) {
    const values = { ...opts.peek(), [key]: value }
    const { visible, position, index, icon, label } = values
    settings.setPanelButton([visible, position, index, icon, label])
  }

  function pickIcon() {
    const filter = new Gtk.FileFilter()
    filter.add_mime_type("image/*")

    const dialog = new Gtk.FileDialog({
      title: t("Choose Image"),
      defaultFilter: filter,
    })

    dialog.open(window, null, (_, res) => {
      try {
        const file = dialog.open_finish(res)
        const path = file?.get_path()
        if (path) set("icon", path)
      } catch (error) {
        logger.error(error)
      }
    })
  }

  const positionLabels = {
    [0]: t("Left"),
    [1]: t("Middle"),
    [2]: t("Right"),
  }

  const spinButtonStyle = style({
    "& text": {
      "min-width": "0",
    },
  })

  return (
    <Adw.PreferencesGroup title={t("Panel Button Settings")}>
      <Adw.ExpanderRow
        title={t("Enable Panel Button")}
        subtitle={opts.as(({ label, icon, visible }) =>
          visible
            ? !label && !icon
              ? t("Leaving label and icon will result in an empty button")
              : ""
            : "",
        )}
        expanded={opts.as(({ visible }) => visible)}
        onNotifyExpanded={({ expanded }) => set("visible", expanded)}
        ref={(self) => {
          let done = false
          traverseWidgetTree(self, (w) => {
            if (w instanceof Gtk.Label && w.cssClasses.includes("subtitle") && !done) {
              done = (w.add_css_class("warning"), true)
            }
          })
        }}
      >
        <Gtk.Switch
          slot="suffix"
          valign={Gtk.Align.CENTER}
          active={opts.as(({ visible }) => visible)}
          onNotifyActive={({ active }) => set("visible", active)}
        />
        <Adw.ActionRow
          cssClasses={["property"]}
          title={t("Icon")}
          subtitle={opts.as(({ icon }) => icon)}
        >
          <Gtk.Button
            visible={opts.as(({ icon }) => !!icon)}
            class="destructive-action flat"
            iconName="edit-clear-symbolic"
            valign={Gtk.Align.CENTER}
            tooltipText={t("Remove icon")}
            onClicked={() => set("icon", "")}
          />
          <Gtk.Button
            class="flat"
            valign={Gtk.Align.CENTER}
            iconName="folder-symbolic"
            tooltipText={t("Pick an image file")}
            onClicked={pickIcon}
          />
          <Gtk.Button
            class="flat"
            tooltipText={t("Pick a named icon")}
            valign={Gtk.Align.CENTER}
            iconName="view-list-bullet-symbolic"
            onClicked={async () => {
              const icon = await openDialog(IconPickerDialog)
              if (icon) set("icon", icon)
            }}
          />
        </Adw.ActionRow>
        <Adw.EntryRow
          visible={settings.showHiddenOptions}
          title={t("Label")}
          text={opts.peek().label}
          onNotifyText={({ text }) => set("label", text)}
        />
        <Adw.ComboRow
          visible={settings.showHiddenOptions}
          title={t("Position")}
          cssClasses={["combo", "spin"]}
          model={Gtk.StringList.new(Object.values(positionLabels))}
          selected={opts.as(({ position }) => position)}
          onNotifySelected={({ selected }) => set("position", selected)}
        >
          <Gtk.Separator
            slot="suffix"
            marginTop={8}
            marginBottom={8}
            marginStart={12}
            marginEnd={12}
            orientation={Gtk.Orientation.VERTICAL}
          />
          <Gtk.SpinButton slot="suffix" class={spinButtonStyle} valign={Gtk.Align.CENTER}>
            <Gtk.Adjustment
              lower={0}
              upper={16}
              pageIncrement={1}
              stepIncrement={1}
              value={opts.as(({ index }) => index)}
              onNotifyValue={({ value }) => set("index", value)}
            />
          </Gtk.SpinButton>
        </Adw.ComboRow>
      </Adw.ExpanderRow>
    </Adw.PreferencesGroup>
  )
}
