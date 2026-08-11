import { usePrefs } from "#prefs/index"
import { useToggleGroup } from "#prefs/utils"
import { LabelLayout, type LayoutSchema } from "#schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { bind } from "gnim"

export default function LayoutRows<S extends LayoutSchema>(props: {
  schema: S
  onChange: (schema: S) => void
}) {
  const schema: LayoutSchema = props.schema
  const { gettext: t } = usePrefs()

  const set = <Key extends keyof LayoutSchema>(key: Key, value: LayoutSchema[Key]) => {
    schema[key] = value
    props.onChange(props.schema)
  }

  const setMargin = (i: number, value: number) => {
    const [t = 2, r = 2, b = 2, l = 2] = schema.margin
    const margin = [t, r, b, l]
    margin[i] = value
    schema.margin = margin
    props.onChange(props.schema)
  }

  const labelLayoutLabels: Record<LabelLayout, string> = {
    [LabelLayout.BOTH]: t("Name and Description"),
    [LabelLayout.NAME]: t("Name Only"),
    [LabelLayout.DESCRIPTION]: t("Description Only"),
    [LabelLayout.BOTH_INLINE]: t("Both Inline"),
    [LabelLayout.NONE]: t("None"),
  }

  return (
    <>
      <Adw.ActionRow
        title={t("Grid Orientation")}
        subtitle={t("Orientation of the grid and button content")}
      >
        <Gtk.Box valign={Gtk.Align.CENTER} spacing={4}>
          <Gtk.Button
            onClicked={() => set("verticalGrid", true)}
            ref={useToggleGroup(bind(schema, "verticalGrid"))}
          >
            {t("Vertical")}
          </Gtk.Button>
          <Gtk.Button
            onClicked={() => set("verticalGrid", false)}
            ref={useToggleGroup(bind(schema, "verticalGrid").as((v) => !v))}
          >
            {t("Horizontal")}
          </Gtk.Button>
        </Gtk.Box>
      </Adw.ActionRow>
      <Adw.ActionRow
        title={t("Button Content Orientation")}
        subtitle={t("Orientation of the grid and button content")}
      >
        <Gtk.Box valign={Gtk.Align.CENTER} spacing={4}>
          <Gtk.Button
            onClicked={() => set("verticalButton", true)}
            ref={useToggleGroup(bind(schema, "verticalButton"))}
          >
            {t("Vertical")}
          </Gtk.Button>
          <Gtk.Button
            onClicked={() => set("verticalButton", false)}
            ref={useToggleGroup(bind(schema, "verticalButton").as((v) => !v))}
          >
            {t("Horizontal")}
          </Gtk.Button>
        </Gtk.Box>
      </Adw.ActionRow>
      <Adw.SpinRow
        title={t("Result Limit")}
        subtitle={t("Number of result items to show")}
      >
        <Gtk.Adjustment
          lower={1}
          upper={32}
          pageIncrement={1}
          stepIncrement={1}
          value={bind(schema, "limit")}
          onNotifyValue={({ value }) => set("limit", value)}
        />
      </Adw.SpinRow>
      <Adw.SpinRow
        title={t("Grid Breakpoint")}
        subtitle={bind(schema, "verticalGrid").as((v) =>
          v ? t("The number of items in a column") : t("The number of items in a row"),
        )}
      >
        <Gtk.Adjustment
          lower={1}
          upper={32}
          pageIncrement={1}
          stepIncrement={1}
          value={bind(schema, "breakpoint")}
          onNotifyValue={({ value }) => set("breakpoint", value)}
        />
      </Adw.SpinRow>
      <Adw.SpinRow title={t("Icon Size")} subtitle={t("Size of button icons")}>
        <Gtk.Adjustment
          lower={16}
          upper={128}
          pageIncrement={1}
          stepIncrement={1}
          value={bind(schema, "iconsize")}
          onNotifyValue={({ value }) => set("iconsize", value)}
        />
      </Adw.SpinRow>
      <Adw.SpinRow
        title={t("Padding")}
        subtitle={t("Space between button content and its border")}
      >
        <Gtk.Adjustment
          lower={0}
          upper={56}
          pageIncrement={1}
          stepIncrement={1}
          value={bind(schema, "padding")}
          onNotifyValue={({ value }) => set("padding", value)}
        />
      </Adw.SpinRow>
      <Adw.SpinRow title={t("Gap")} subtitle={t("Space between rows and columns")}>
        <Gtk.Adjustment
          lower={0}
          upper={56}
          pageIncrement={1}
          stepIncrement={1}
          value={bind(schema, "gap")}
          onNotifyValue={({ value }) => set("gap", value)}
        />
      </Adw.SpinRow>
      <Adw.ActionRow title={t("Margin")} subtitle={t("Space around the grid")}>
        {[0, 1, 2, 3].map((index) => (
          <Gtk.MenuButton cssClasses={["flat"]} valign={Gtk.Align.CENTER}>
            <Gtk.Label
              class="body"
              label={bind(schema, "margin").as((m) => `${m[index] ?? 2}`)}
            />
            <Gtk.Popover>
              <Gtk.SpinButton>
                <Gtk.Adjustment
                  lower={0}
                  upper={56}
                  pageIncrement={1}
                  stepIncrement={1}
                  value={bind(schema, "margin").as((m) => m[index] ?? 2)}
                  onNotifyValue={({ value }) => setMargin(index, value)}
                />
              </Gtk.SpinButton>
            </Gtk.Popover>
          </Gtk.MenuButton>
        ))}
      </Adw.ActionRow>
      <Adw.ComboRow
        title={t("Label")}
        model={Gtk.StringList.new(Object.values(labelLayoutLabels))}
        selected={bind(schema, "label")}
        onNotifySelected={({ selected }) => set("label", selected as LabelLayout)}
      />
    </>
  )
}
