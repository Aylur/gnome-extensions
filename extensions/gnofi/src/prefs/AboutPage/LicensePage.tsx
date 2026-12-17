import { licensePath } from "#/prefs/data"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import { readFile } from "#/prefs/utils"
import { style } from "@gnim-js/gtk4"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"

export default function LicensePage({ ref, resolve }: DialogProps<void>) {
  const { gettext: t } = usePrefs()

  return (
    <Adw.NavigationPage ref={ref} title={t("License")} onHidden={() => resolve()}>
      <Adw.ToolbarView>
        <Adw.HeaderBar slot="top">
          <Adw.WindowTitle slot="title" title={t("License")} />
        </Adw.HeaderBar>
        <Gtk.ScrolledWindow>
          <Gtk.Label
            class={[
              "monospace",
              // so it better fits in the default 640w window
              style({ "font-size": "0.88rem" }),
            ]}
            label={readFile(licensePath())}
            halign={Gtk.Align.CENTER}
          />
        </Gtk.ScrolledWindow>
      </Adw.ToolbarView>
    </Adw.NavigationPage>
  )
}
