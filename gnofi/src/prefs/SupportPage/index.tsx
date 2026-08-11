import Spinner from "#prefs/components/Spinner"
import { kofiIcon, paypalIcon } from "#prefs/data"
import type { DialogComponent, DialogProps } from "#prefs/dialog"
import { usePrefs } from "#prefs/index"
import { isValidUri, openUri } from "#prefs/utils"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import { computed, createState, For } from "gnim"
import { fetch } from "gnim/fetch"

const github = "https://github.com/sponsors/aylur"
const kofi = "https://ko-fi.com/aylur"
const paypal = "https://paypal.me/KristofDemeter"

type Donator = {
  image?: string
  name: string
  amount: string
  message?: string
}

function validate(res: unknown): Array<Donator> {
  if (!Array.isArray(res)) return []

  return res.filter((d) => {
    if ("image" in d && (typeof d.image !== "string" || !isValidUri(d.image)))
      return false
    if ("recurrence" in d && typeof d.recurrence !== "string") return false
    return (
      "name" in d &&
      typeof d.name === "string" &&
      "amount" in d &&
      typeof d.amount === "string"
    )
  })
}

function DonateAlert({ ref, resolve, url }: DialogProps<void> & { url: string }) {
  const { gettext: t } = usePrefs()

  return (
    <Adw.AlertDialog
      ref={(self) => {
        ref(self)
        self.add_response("ok", t("Open URL"))
      }}
      onClosed={() => resolve()}
      onResponse:ok={(self) => {
        openUri(url)
        self.close()
      }}
      heading={t("Donations are not automatic")}
      body={t(
        "The management of the donation list is not an automatic process. If you want to appear in the list below, make sure to mention in the donation description that it is for the Gnofi Gnome extension.",
      )}
    />
  )
}

function donateAlert(url: string): DialogComponent<void> {
  return function ({ ref, resolve }) {
    return <DonateAlert ref={ref} resolve={resolve} url={url} />
  }
}

export default function SupportPage() {
  const { gettext: t, openDialog } = usePrefs()
  const [loading, setLoading] = createState(true)
  const [error, setError] = createState("")
  const [donators, setDonators] = createState(new Array<Donator>())
  const noDonators = computed(() => !loading() && !error() && donators().length === 0)

  void fetch(import.meta.DONATORS_LIST_URL)
    .then((out) => {
      if (out.status !== 200) throw Error(out.statusText)
      return out.json() as unknown
    })
    .then((json) => setDonators(validate(json)))
    .catch((err) => setError(`${err}`))
    .finally(() => setLoading(false))

  return (
    <Adw.PreferencesPage
      name="support"
      title={t("Support")}
      iconName="emote-love-symbolic"
    >
      <Adw.PreferencesGroup
        title={t("Support Gnofi")}
        description={t(
          "If you enjoy using Gnofi and would like to help support its continued development, consider making a donation.",
        )}
      >
        <Adw.ActionRow
          title={t("Sponsor me on GitHub")}
          activatable
          tooltipText={github}
          onActivated={() => openDialog(donateAlert(github))}
        >
          <Gtk.Image slot="prefix" pixelSize={24} iconName="github-symbolic" />
          <Gtk.Image iconName="adw-external-link-symbolic" />
        </Adw.ActionRow>
        <Adw.ActionRow
          title={t("Support me on Ko-fi")}
          activatable
          tooltipText={kofi}
          onActivated={() => openDialog(donateAlert(kofi))}
        >
          <Gtk.Image slot="prefix" pixelSize={24} gicon={kofiIcon} />
          <Gtk.Image iconName="adw-external-link-symbolic" />
        </Adw.ActionRow>
        <Adw.ActionRow
          title={t("Donate via PayPal")}
          activatable
          tooltipText={paypal}
          onActivated={() => openDialog(donateAlert(paypal))}
        >
          <Gtk.Image slot="prefix" pixelSize={24} gicon={paypalIcon} />
          <Gtk.Image iconName="adw-external-link-symbolic" />
        </Adw.ActionRow>
      </Adw.PreferencesGroup>
      <Adw.PreferencesGroup
        title={t("Donators")}
        description={noDonators.as((no) =>
          no
            ? t(
                "There have been no donations yet. Be the first one to appear on this list!",
              )
            : t("A huge thank you to these people who have supported Gnofi!"),
        )}
      >
        <Spinner slot="header-suffix" valign={Gtk.Align.CENTER} visible={loading} />
        <Adw.ActionRow
          visible={error.as(Boolean)}
          title={t("Failed to retrieve list of contributors")}
          subtitle={error}
        >
          <Gtk.Image slot="prefix" iconName="face-sad-symbolic" />
        </Adw.ActionRow>
        <For each={donators}>
          {({ image, name, message, amount }) => (
            <Adw.ActionRow title={name} subtitle={message}>
              {image && (
                <Gtk.Picture
                  slot="prefix"
                  marginTop={8}
                  marginBottom={8}
                  file={Gio.File.new_for_uri(image)}
                  css="border-radius:5px;"
                />
              )}
              <Gtk.Label label={amount} />
            </Adw.ActionRow>
          )}
        </For>
        <Adw.ActionRow
          visible={noDonators}
          title={t("This could be your name")}
          subtitle={t("Possibly a monthly donator")}
        >
          <Gtk.Image slot="prefix" pixelSize={32} iconName="avatar-default-symbolic" />
          <Gtk.Label label="10$" />
        </Adw.ActionRow>
      </Adw.PreferencesGroup>
      <Adw.PreferencesGroup>
        <Gtk.Label
          vexpand
          valign={Gtk.Align.END}
          class="dimmed"
          wrap
          label={t(
            "If you have donated and I haven't yet added you to this list, contact me.",
          )}
        />
      </Adw.PreferencesGroup>
    </Adw.PreferencesPage>
  )
}
