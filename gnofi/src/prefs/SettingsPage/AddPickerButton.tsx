import { usePrefs } from "#/prefs/index"
import { AppPickerSchema, type PickerSchema } from "#/schema"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { computed, With, type Accessor } from "gnim"

export default function AddPickerButton(props: {
  pickerList: Accessor<Array<PickerSchema>>
  onAddProvider(): void
  onAddExternal(): void
  onAddAppPicker(): void
}) {
  let popover: Gtk.Popover

  const { settings, gettext: t } = usePrefs()

  const hasAppPicker = computed(() =>
    props.pickerList().some((p) => p instanceof AppPickerSchema),
  )

  return (
    <With value={settings.showHiddenOptions}>
      {(hidden) =>
        hidden ? (
          <Gtk.MenuButton>
            <Adw.ButtonContent iconName="list-add-symbolic" label={t("Add Picker")} />
            <Gtk.Popover ref={(self) => (popover = self)}>
              <Gtk.Box orientation={Gtk.Orientation.VERTICAL}>
                <Gtk.Button
                  class="flat"
                  onClicked={() => {
                    popover.popdown()
                    props.onAddProvider()
                  }}
                >
                  <Gtk.Box spacing={4}>
                    <Gtk.Image iconName="system-search-symbolic" />
                    <Gtk.Label label={t("Search Provider")} />
                  </Gtk.Box>
                </Gtk.Button>
                <Gtk.Button
                  class="flat"
                  onClicked={() => {
                    popover.popdown()
                    props.onAddExternal()
                  }}
                >
                  <Gtk.Box spacing={4}>
                    <Gtk.Image iconName="application-x-executable-symbolic" />
                    <Gtk.Label label={t("External IPC plugin")} />
                  </Gtk.Box>
                </Gtk.Button>
                <Gtk.Button
                  class="flat"
                  onClicked={() => {
                    popover.popdown()
                    props.onAddAppPicker()
                  }}
                  visible={hasAppPicker.as((a) => !a)}
                >
                  <Gtk.Box spacing={4}>
                    <Gtk.Image iconName="system-search-symbolic" />
                    <Gtk.Label label={t("App Picker")} />
                  </Gtk.Box>
                </Gtk.Button>
              </Gtk.Box>
            </Gtk.Popover>
          </Gtk.MenuButton>
        ) : (
          <Gtk.Button onClicked={props.onAddProvider}>
            <Adw.ButtonContent
              iconName="list-add-symbolic"
              label={t("Add Search Provider")}
            />
          </Gtk.Button>
        )
      }
    </With>
  )
}
