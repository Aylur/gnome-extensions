import { traverseWidgetTree } from "#/prefs/utils"
import Adw from "gi://Adw"
import type GObject from "gi://GObject"
import Gtk from "gi://Gtk"
import { bind, effect, onCleanup, render } from "gnim"
import { property, register } from "gnim/gobject"
import { usePrefs } from ".."

type State = "error" | "warning" | "none"

interface EntryRowProps {
  state: State
  explanation: string
}

@register
export default class EntryRow extends Adw.EntryRow {
  declare $readableProperties: Adw.EntryRow.ReadableProperties & EntryRowProps
  declare $writableProperties: Adw.EntryRow.WritableProperties & EntryRowProps

  @property(String) declare state
  @property(String) declare explanation

  constructor({
    state: _state = "none",
    explanation = "",
    ...props
  }: Partial<GObject.ConstructorProps<EntryRow>>) {
    super(props)
    this.state = _state
    this.explanation = explanation

    const { renderer } = usePrefs()
    const state = bind(this as EntryRow, "state")
    const expl = bind(this as EntryRow, "explanation")
    const labels = new Array<Gtk.Label>()

    traverseWidgetTree(this, (w) => {
      if (w instanceof Gtk.Label) {
        labels.push(w)
        render(renderer, () => <Gtk.Label construct={w} css="transition:200ms;" />)
      }
    })

    effect(() => {
      if (state() !== "none") {
        labels.map((l) => {
          l.add_css_class(state())
          l.remove_css_class("dimmed")
        })
      } else {
        labels.map((l) => {
          l.remove_css_class("error")
          l.remove_css_class("warning")
          l.add_css_class("dimmed")
        })
      }
    })

    onCleanup(() => {
      labels.length = 0
    })

    render(renderer, () => (
      <EntryRow construct={this as EntryRow}>
        <Gtk.MenuButton
          slot="suffix"
          canFocus={false}
          valign={Gtk.Align.CENTER}
          visible={expl.as(Boolean)}
          iconName="dialog-information-symbolic"
          ref={(self) => self.add_css_class("flat")}
        >
          <Gtk.Popover>
            <Gtk.Label
              maxWidthChars={32}
              useMarkup
              wrap
              marginTop={8}
              marginBottom={8}
              marginEnd={10}
              marginStart={10}
              label={expl}
            />
          </Gtk.Popover>
        </Gtk.MenuButton>
      </EntryRow>
    ))
  }
}
