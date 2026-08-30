import Spinner from "#prefs/components/Spinner"
import { usePrefs } from "#prefs/index"
import { isValidUri } from "#prefs/utils"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import { computed, createState, For } from "gnim"
import { fetch } from "gnim/fetch"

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

export default function DonatorsGroup() {
  const { gettext: t } = usePrefs()
  const [loaded, setLoaded] = createState(false)
  const [loading, setLoading] = createState(false)
  const [error, setError] = createState("")
  const [donators, setDonators] = createState(new Array<Donator>())
  const noDonators = computed(
    () => loaded() && !loading() && !error() && donators().length === 0,
  )

  // the list is fetched from the network only on explicit user request
  function load() {
    setLoading(true)
    setError("")

    void fetch(import.meta.DONATORS_LIST_URL)
      .then((out) => {
        if (out.status !== 200) throw Error(out.statusText)
        return out.json() as unknown
      })
      .then((json) => setDonators(validate(json)))
      .catch((err) => setError(`${err}`))
      .finally(() => {
        setLoading(false)
        setLoaded(true)
      })
  }

  const description = computed(() => {
    if (!loaded()) return t("Fetch the list of donators from GitHub")
    if (noDonators())
      return t(
        "There have been no donations yet. Be the first one to appear on this list!",
      )
    return t("A huge thank you to these people who have supported Gnofi!")
  })

  return (
    <Adw.PreferencesGroup title={t("Donators")} description={description}>
      <Gtk.Box slot="header-suffix" valign={Gtk.Align.CENTER} spacing={8}>
        <Spinner visible={loading} />
        <Gtk.Button
          class="flat"
          sensitive={loading.as((l) => !l)}
          tooltipText={import.meta.DONATORS_LIST_URL}
          onClicked={load}
        >
          <Adw.ButtonContent
            iconName={loaded.as((l) =>
              l ? "view-refresh-symbolic" : "folder-download-symbolic",
            )}
            label={loaded.as((l) => (l ? t("Refresh") : t("Load")))}
          />
        </Gtk.Button>
      </Gtk.Box>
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
  )
}
