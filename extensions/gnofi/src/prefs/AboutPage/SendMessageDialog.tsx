import EntryRow from "#/prefs/components/EntryRow"
import type { DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import GLib from "gi://GLib"
import Gtk from "gi://Gtk"
import Soup from "gi://Soup"
import { createState, With } from "gnim"
import MessageRow from "./MessageRow"
import Gio from "gi://Gio"

export default function SendMessageDialog({ ref, resolve }: DialogProps<void>) {
  const { gettext: t, logger, toast, soup } = usePrefs()
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const cancellable = new Gio.Cancellable()
  const [text, setText] = createState<string>(t("Hi! I wanted to ask about..."))
  const [email, setEmail] = createState("")
  const [sending, setSending] = createState(false)

  function sendEmail() {
    setSending(true)
    const msg = Soup.Message.new("POST", "https://inbox.aylur.dev/")!

    msg.set_request_body_from_bytes(
      "application/json",
      encoder.encode(
        JSON.stringify({
          context: "Gnofi",
          subject: "Gnofi",
          from: email.peek(),
          text: text.peek(),
        }),
      ),
    )

    return new Promise<void>((resolve) => {
      soup.send_and_read_async(msg, GLib.PRIORITY_DEFAULT, cancellable, (_, res) => {
        try {
          const bytes = soup.send_and_read_finish(res)
          if (msg.statusCode >= 200 && msg.statusCode < 300) {
            toast(t("Message sent"))
          } else {
            toast(t("Failed to send the message"))
            logger.error(Error(decoder.decode(bytes.toArray())))
          }
        } catch (error) {
          logger.error(error)
          toast(t("Failed to send the message"))
        } finally {
          resolve()
        }
      })
    })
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
                    <Adw.Spinner />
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
              maxLength={100}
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
