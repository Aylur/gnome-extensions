import { findProviders } from "#/gnofi"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import { getSymbolicAppIcon } from "#/prefs/utils"
import Adw from "gi://Adw"
import GioUnix from "gi://GioUnix"
import Gtk from "gi://Gtk"
import { computed, createState, effect, For } from "gnim"

export type Provider = ReturnType<typeof findProviders>[number]

interface Props extends DialogProps<Provider | null> {
  filter?(provider: Provider): boolean
}

export default function AddSearchProviderDialog({ filter, ref, resolve }: Props) {
  let searchentry: Gtk.SearchEntry

  const { window, gettext: t, logger } = usePrefs()
  const [search, setSearch] = createState("")

  const fullList = findProviders(logger)
    .filter((p) => filter?.(p) ?? true)
    .map((provider) => ({
      ...provider,
      app: GioUnix.DesktopAppInfo.new(provider.desktopId),
    }))
    .filter(
      (item): item is Provider & { app: GioUnix.DesktopAppInfo } => item.app !== null,
    )

  const list = computed(() =>
    search() === ""
      ? fullList
      : fullList.filter(({ app }) => app?.get_name().toLowerCase().includes(search())),
  )

  effect(() => {
    searchentry.set_key_capture_widget(window)
  })

  return (
    <Adw.Dialog
      ref={ref}
      title={t("Pick a Provider")}
      onClosed={() => resolve(null)}
      contentWidth={400}
    >
      <Adw.ToolbarView topBarStyle={Adw.ToolbarStyle.RAISED}>
        <Adw.HeaderBar slot="top">
          <Gtk.SearchEntry
            slot="title"
            ref={(self) => (searchentry = self)}
            onSearchChanged={({ text }) => setSearch(text.toLowerCase())}
            onStopSearch={() => resolve(null)}
            placeholderText={t("Pick a provider")}
            searchDelay={0}
          />
        </Adw.HeaderBar>
        <Gtk.ScrolledWindow propagateNaturalHeight propagateNaturalWidth>
          <Gtk.Box orientation={Gtk.Orientation.VERTICAL} css="padding: 12px;">
            <For each={list}>
              {({ app, ...provider }, _, icon = getSymbolicAppIcon(app)) => (
                <Gtk.Button class="flat" onClicked={() => resolve(provider)}>
                  <Gtk.Box spacing={4}>
                    {icon && <Gtk.Image gicon={icon} pixelSize={26} />}
                    <Gtk.Label label={app.get_name()} />
                  </Gtk.Box>
                </Gtk.Button>
              )}
            </For>
          </Gtk.Box>
        </Gtk.ScrolledWindow>
      </Adw.ToolbarView>
    </Adw.Dialog>
  )
}
