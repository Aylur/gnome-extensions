import { usePrefs } from "#/prefs/index"
import { AppPickerSchema, PickerSchema } from "#/schema"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import { type Accessor, type GnimNode } from "gnim"
import ConfirmDialog from "../ConfirmDialog"
import DragAndDrop from "./DragAndDrop"

export default function Row(props: {
  gicon?: Gio.Icon | null
  iconName?: string
  label: string
  value: string
  children?: GnimNode
  schema: PickerSchema
  removable?: Accessor<boolean>
  onRemove?: () => void
  swappable?: Accessor<boolean>
  onSwap?: (a: PickerSchema, b: PickerSchema) => void
  command?: boolean
}) {
  const { openDialog, gettext: t } = usePrefs()
  const {
    gicon,
    iconName,
    label,
    value,
    schema,
    removable,
    swappable,
    onRemove,
    onSwap,
  } = props

  return (
    <Adw.ActionRow cssClasses={["property"]} title={label} subtitle={value}>
      {iconName && <Gtk.Image slot="prefix" iconName={iconName} pixelSize={32} />}
      {gicon && <Gtk.Image slot="prefix" gicon={gicon} pixelSize={32} />}
      <Gtk.Image
        slot="prefix"
        visible={swappable}
        class="dimmed"
        iconName="list-drag-handle-symbolic"
      />
      {props.command && (
        <Gtk.Label label={schema.id} class="dimmed" valign={Gtk.Align.CENTER} />
      )}
      <Gtk.Button
        visible={removable}
        class="flat destructive-action"
        valign={Gtk.Align.CENTER}
        onClicked={async () => {
          const confirmed = await openDialog<boolean>(({ ref, resolve }) => (
            <ConfirmDialog
              ref={ref}
              resolve={resolve}
              heading={t("Remove Picker?")}
              body={t("Are you sure you want to remove %s?").format(
                schema instanceof AppPickerSchema ? t("App Picker") : schema.name,
              )}
              confirmText={t("Remove")}
              type="destructive"
            />
          ))
          if (confirmed) onRemove?.()
        }}
      >
        <Gtk.Image iconName="user-trash-symbolic" />
      </Gtk.Button>
      {props.children}
      <DragAndDrop
        type={PickerSchema}
        enable={swappable}
        onPrepare={() => schema}
        onDrop={(value) => {
          if (value !== schema && onSwap) {
            onSwap(value, schema)
          }
          return true
        }}
      >
        {(parent) => (
          <Gtk.ListBox
            css="margin:12px;"
            class="background boxed-list"
            widthRequest={parent.get_width()}
          >
            <Adw.ActionRow cssClasses={["property"]} title={label} subtitle={value}>
              {iconName && <Gtk.Image slot="prefix" iconName={iconName} pixelSize={32} />}
              {gicon && <Gtk.Image slot="prefix" gicon={gicon} pixelSize={32} />}
              <Gtk.Image
                slot="prefix"
                class="dimmed"
                iconName="list-drag-handle-symbolic"
              />
              <Gtk.Button class="flat destructive-action" valign={Gtk.Align.CENTER}>
                <Gtk.Image iconName="user-trash-symbolic" />
              </Gtk.Button>
              <Gtk.Button class="flat" valign={Gtk.Align.CENTER}>
                <Gtk.Image iconName="org.gnome.Settings-symbolic" />
              </Gtk.Button>
            </Adw.ActionRow>
          </Gtk.ListBox>
        )}
      </DragAndDrop>
    </Adw.ActionRow>
  )
}
