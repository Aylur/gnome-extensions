import Gtk from "gi://Gtk"
import Adw from "gi://Adw"
import { bind, createState, effect } from "gnim"
import { style } from "@gnim-js/gtk4"
import { usePrefs } from "#/prefs/index"

// optional dependency
const GtkSource = await import("gi://GtkSource?version=5")
  .then((m) => m.default)
  .catch(() => null)

function TextView(props: { code: string; langId: string }) {
  const textStyle = style({
    "background-color": "var(--view-bg-color)",
    "padding": "1em",
  })

  if (GtkSource) {
    const isDark = bind(Adw.StyleManager.get_default(), "dark")
    const scheme = GtkSource.StyleSchemeManager.get_default()

    return (
      <GtkSource.View editable={false} monospace class={textStyle}>
        <GtkSource.Buffer
          text={props.code}
          highlightSyntax
          language={
            GtkSource.LanguageManager.get_default().get_language(props.langId) || void 0
          }
          styleScheme={isDark.as((dark) =>
            scheme.get_scheme(`Adwaita${dark ? "-dark" : ""}`)!,
          )}
        />
      </GtkSource.View>
    )
  }

  return (
    <Gtk.TextView editable={false} monospace class={textStyle}>
      <Gtk.TextBuffer text={props.code} />
    </Gtk.TextView>
  )
}

export default function Code(props: {
  frame?: boolean
  lang?: string | null
  children: string
  onCopy: (code: string) => void
}) {
  let btn: Gtk.Button
  let overlay: Gtk.Overlay

  const { lang, children: code } = props
  const { gettext: t } = usePrefs()
  const langId = lang === "nu" ? "powershell" : lang || "text"
  const [hovered, setHovered] = createState(false)

  effect(() => {
    overlay.set_measure_overlay(btn, true)
  })

  return (
    <Gtk.Overlay {...(lang && { name: lang })} ref={(self) => (overlay = self)}>
      <Gtk.EventControllerMotion
        onEnter={() => setHovered(true)}
        onLeave={() => setHovered(false)}
      />
      {props.frame ? (
        <Gtk.Frame class="view">
          <Gtk.ScrolledWindow
            vscrollbarPolicy={Gtk.PolicyType.NEVER}
            hscrollbarPolicy={Gtk.PolicyType.AUTOMATIC}
          >
            <TextView code={code} langId={langId} />
          </Gtk.ScrolledWindow>
        </Gtk.Frame>
      ) : (
        <TextView code={code} langId={langId} />
      )}
      {lang && (
        <Gtk.Label
          slot="overlay"
          label={lang}
          opacity={hovered.as((h) => (h ? 0 : 0.8))}
          halign={Gtk.Align.END}
          valign={Gtk.Align.START}
          marginTop={8}
          marginEnd={8}
        />
      )}
      <Gtk.Button
        slot="overlay"
        ref={(self) => (btn = self)}
        css="margin:.5em;"
        opacity={hovered.as((h) => (h ? 1 : 0))}
        halign={Gtk.Align.END}
        valign={Gtk.Align.START}
        onClicked={() => props.onCopy(code)}
        iconName="edit-copy-symbolic"
        tooltipText={t("Copy to Clipboard")}
      />
    </Gtk.Overlay>
  )
}
