import EntryRow from "#prefs/components/EntryRow"
import Spinner from "#prefs/components/Spinner"
import type { DialogProps } from "#prefs/dialog"
import { usePrefs } from "#prefs/index"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { createState, With } from "gnim"
import fetch from "gnim/fetch"
import MessageRow from "./MessageRow"

export default function SendMessageDialog({ ref, resolve }: DialogProps<void>) {
  const { gettext: t, logger, toast } = usePrefs()
  const [text, setText] = createState<string>(t("Hi! I wanted to ask about..."))
  const [email, setEmail] = createState("")
  const [sending, setSending] = createState(false)

  async function sendEmail() {
    setSending(true)
    try {
      const res = await fetch("https://inbox.aylur.dev/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          context: "Gnofi",
          subject: "Gnofi",
          from: email.peek(),
          text: text.peek(),
        }),
      })

      if (!res.ok) {
        throw Error(await res.text())
      }

      toast(t("Message sent"))
    } catch (error) {
      logger.error(error)
      toast(t("Failed to send the message"))
    } finally {
      resolve()
    }
  }

  return (
    <Adw.Dialog
      ref={ref}
      title={t("Send a direct message")}
      onClosed={() => resolve()}
      contentWidth={420}
    >
      <Adw.ToolbarView>
        <Adw.HeaderBar
          showEndTitleButtons={false}
          showStartTitleButtons={false}
          slot="top"
        >
          <Gtk.Button onClicked={() => resolve()} slot="start" label={t("Cancel")} />
          <Gtk.Button
            slot="end"
            onClicked={() => void sendEmail()}
            class="suggested-action"
            sensitive={text.as((t) => t.length >= 100)}
            tooltipText={text.as((v) =>
              v.length < 100
                ? t("The message needs to be at least a 100 characters long")
                : t("Send an HTTP request to %s").format("https://inbox.aylur.dev"),
            )}
          >
            <With value={sending}>
              {(sending) =>
                sending ? (
                  <Gtk.Box spacing={3}>
                    <Spinner />
                    <Gtk.Label label={t("Sending")} />
                  </Gtk.Box>
                ) : (
                  <Adw.ButtonContent iconName="mail-unread-symbolic" label={t("Send")} />
                )
              }
            </With>
          </Gtk.Button>
        </Adw.HeaderBar>
        <Gtk.Box
          marginBottom={6}
          marginEnd={6}
          marginStart={6}
          orientation={Gtk.Orientation.VERTICAL}
        >
          <Adw.PreferencesGroup>
            <EntryRow
              title={t("Email (Optional)")}
              explanation={t(
                "An optional email that I can respond to in case of a question.",
              )}
              onNotifyText={({ text }) => setEmail(text.slice(0, 100))}
              maxLength={Adw.MINOR_VERSION >= 6 ? 100 : undefined}
            />
            <MessageRow
              title={t("Message")}
              initalText={text.peek()}
              onChanged={(text) => setText(text)}
            />
          </Adw.PreferencesGroup>
        </Gtk.Box>
      </Adw.ToolbarView>
    </Adw.Dialog>
  )
}
