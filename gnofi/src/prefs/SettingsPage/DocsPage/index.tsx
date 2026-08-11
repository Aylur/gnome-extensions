import { ipcDocPath } from "#prefs/data"
import type { DialogProps } from "#prefs/dialog"
import { usePrefs } from "#prefs/index"
import { copyToClipboard, openUri, readFile } from "#prefs/utils"
import { style } from "@gnim-js/gtk4"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import Pango from "gi://Pango"
import {
  computed,
  createRoot,
  createState,
  effect,
  For,
  newObject,
  onCleanup,
  prop,
} from "gnim"
import Markdown from "./Markdown"
import type GLib from "gi://GLib"

const SPLIT_BREAKPOINT = 720

function escapeMarkup(markup: string) {
  const [, , text] = Pango.parse_markup(markup, -1, "")
  return text
}

function headerDepth(label: Gtk.Label): number {
  for (const c of label.cssClasses) {
    if (c.startsWith("title-")) {
      return parseInt(c.slice(6))
    }
  }
  return 0
}

export default function DocsPage({ ref, resolve }: DialogProps<void>) {
  let searchentry: Gtk.SearchEntry
  let searchbar: Gtk.SearchBar
  let viewport: Gtk.Viewport
  let contentpage: Adw.NavigationPage
  let scrollTimeout: GLib.Source

  const { gettext: t, window, toast } = usePrefs()
  const [headers, setHeaders] = createState(new Array<Gtk.Label>())
  const [search, setSearch] = createState("")
  const [collapsed, setCollapsed] = createState(false)
  const [showSideBar, setShowSideBar] = createState(false)
  const [searchModeEnabled, setSearchModeEnabled] = createState(false)
  const toc = computed(() => headers().filter((toc) => headerDepth(toc) < 4))
  const ipcDoc = JSON.parse(readFile(ipcDocPath))

  const searchBarStyle = style({
    "&>revealer >box": {
      "background-color": "transparent",
    },
  })

  onCleanup(() => {
    if (scrollTimeout) clearTimeout(scrollTimeout)
  })

  function navigate(name: string) {
    setSearchModeEnabled(false)

    if (name.startsWith("#")) name = name.slice(1)
    if (name.startsWith("./#")) name = name.slice(3)

    const widget = headers.peek().find((label) => label.name === name)

    if (widget) {
      // FIXME: this scrolls from the bottom and looks bad
      const adj = viewport.vadjustment!
      adj.value = adj.upper - adj.pageSize
      if (scrollTimeout) clearTimeout(scrollTimeout)
      scrollTimeout = setTimeout(() => viewport.scroll_to(widget, null), 100)

      if (collapsed.peek()) {
        setShowSideBar(false)
      }
    } else {
      openUri(name)
    }
  }

  function startSearch() {
    setShowSideBar(true)
    setSearchModeEnabled(true)
    searchentry.grab_focus()
  }

  function readOnline() {
    toast(
      createRoot((dispose) =>
        newObject(Adw.Toast, {
          title: prop(t("You can read it online.")),
          buttonLabel: prop(t("Open in Browser")),
          onDismissed: dispose,
          onButtonClicked: () => {
            dispose()
            openUri(import.meta.DOCS_URL)
          },
        }),
      ),
    )
  }

  function init(page: Adw.NavigationPage) {
    if (window.get_width() > SPLIT_BREAKPOINT) {
      setCollapsed(true)
    }
    ref(page)
  }

  effect(() => {
    searchbar.set_key_capture_widget(contentpage)
  })

  return (
    <Adw.NavigationPage
      ref={init}
      onHidden={() => resolve()}
      title={t("IPC Documentation")}
    >
      <Adw.BreakpointBin widthRequest={100} heightRequest={300}>
        <Adw.Breakpoint
          onApply={() => setCollapsed(true)}
          onUnapply={() => setCollapsed(false)}
          condition={Adw.BreakpointCondition.new_length(
            Adw.BreakpointConditionLengthType.MAX_WIDTH,
            SPLIT_BREAKPOINT,
            Adw.LengthUnit.SP,
          )}
        />

        <Adw.OverlaySplitView
          showSidebar={showSideBar}
          collapsed={collapsed}
          onNotifyShowSidebar={(s) => setShowSideBar(s.showSidebar)}
          onNotifyCollapsed={(s) => setCollapsed(s.collapsed)}
          maxSidebarWidth={200}
        >
          <Adw.NavigationPage
            ref={(self) => (contentpage = self)}
            slot="sidebar"
            title={t("Contents")}
          >
            <Adw.ToolbarView>
              <Adw.HeaderBar slot="top" showTitle>
                <Gtk.Button
                  slot="end"
                  class="flat"
                  iconName="system-search-symbolic"
                  onClicked={startSearch}
                />
              </Adw.HeaderBar>
              <Gtk.Box orientation={Gtk.Orientation.VERTICAL}>
                <Gtk.SearchBar
                  ref={(self) => (searchbar = self)}
                  class={searchBarStyle}
                  name="docs-searcbar"
                  searchModeEnabled={searchModeEnabled}
                  onNotifySearchModeEnabled={(s) =>
                    setSearchModeEnabled(s.searchModeEnabled)
                  }
                >
                  <Gtk.SearchEntry
                    ref={(self) => (searchentry = self)}
                    searchDelay={0}
                    onSearchChanged={({ text }) => setSearch(text)}
                    onStopSearch={() => setSearch("")}
                  />
                </Gtk.SearchBar>
                <Gtk.ScrolledWindow
                  class="undershoot-bottom"
                  vexpand
                  vscrollbarPolicy={Gtk.PolicyType.AUTOMATIC}
                  hscrollbarPolicy={Gtk.PolicyType.NEVER}
                >
                  <Gtk.Box
                    marginStart={12}
                    marginEnd={12}
                    orientation={Gtk.Orientation.VERTICAL}
                  >
                    <For each={toc}>
                      {(label) => (
                        <Gtk.Revealer
                          transitionType={Gtk.RevealerTransitionType.SLIDE_DOWN}
                          revealChild={search.as(
                            (s) =>
                              s === "" ||
                              label.label.toLowerCase().includes(s.toLowerCase()),
                          )}
                        >
                          <Gtk.Button class="flat" onClicked={() => navigate(label.name)}>
                            <Gtk.Label
                              css="font-weight: normal;"
                              marginStart={10 * headerDepth(label)}
                              halign={Gtk.Align.START}
                              label={
                                headerDepth(label) === 1
                                  ? t("Overview")
                                  : escapeMarkup(label.label)
                              }
                            />
                          </Gtk.Button>
                        </Gtk.Revealer>
                      )}
                    </For>
                  </Gtk.Box>
                </Gtk.ScrolledWindow>
                <Gtk.Box
                  marginTop={12}
                  marginBottom={12}
                  marginStart={12}
                  marginEnd={12}
                  spacing={4}
                  valign={Gtk.Align.END}
                  orientation={Gtk.Orientation.VERTICAL}
                >
                  <Gtk.Button
                    class="flat"
                    tooltipText={import.meta.EXAMPLES_URL}
                    onClicked={() => openUri(import.meta.EXAMPLES_URL)}
                  >
                    <Adw.ButtonContent
                      label={t("Full Examples")}
                      iconName="adw-external-link-symbolic"
                    />
                  </Gtk.Button>
                  <Gtk.Button
                    class="flat"
                    tooltipText={import.meta.DOCS_URL}
                    onClicked={() => openUri(import.meta.DOCS_URL)}
                  >
                    <Adw.ButtonContent
                      label={t("Read Online")}
                      iconName="adw-external-link-symbolic"
                    />
                  </Gtk.Button>
                </Gtk.Box>
              </Gtk.Box>
            </Adw.ToolbarView>
          </Adw.NavigationPage>

          <Adw.NavigationPage slot="content" title={t("IPC Documentation")}>
            <Adw.ToolbarView>
              <Adw.HeaderBar slot="top" showTitle showBackButton={collapsed}>
                <Gtk.Button
                  visible={collapsed}
                  onClicked={() => setShowSideBar(true)}
                  iconName="sidebar-show-symbolic"
                  tooltipText={t("Show Table of Contents")}
                />
                <Gtk.Button
                  slot="end"
                  visible={computed(() => !showSideBar() || collapsed())}
                  class="flat"
                  iconName="system-search-symbolic"
                  onClicked={startSearch}
                />
              </Adw.HeaderBar>
              <Gtk.ScrolledWindow hexpand>
                <Gtk.Viewport ref={(self) => (viewport = self)}>
                  <Adw.Clamp maximumSize={800}>
                    <Adw.Bin
                      marginTop={16}
                      marginBottom={16}
                      marginStart={16}
                      marginEnd={16}
                    >
                      {Adw.MINOR_VERSION >= 7 ? (
                        <Markdown
                          ref={(self) => setHeaders(self.headers)}
                          md={ipcDoc}
                          onNavigation={navigate}
                          onCopy={copyToClipboard}
                        />
                      ) : (
                        <Gtk.Button
                          css="padding: 3px 18px; color: var(--destructive-bg-color);"
                          valign={Gtk.Align.CENTER}
                          halign={Gtk.Align.CENTER}
                          onClicked={readOnline}
                        >
                          {t("This page requires libadwaita >=1.7 to be rendered.")}
                        </Gtk.Button>
                      )}
                    </Adw.Bin>
                  </Adw.Clamp>
                </Gtk.Viewport>
              </Gtk.ScrolledWindow>
            </Adw.ToolbarView>
          </Adw.NavigationPage>
        </Adw.OverlaySplitView>
      </Adw.BreakpointBin>
    </Adw.NavigationPage>
  )
}
