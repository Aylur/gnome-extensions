import { usePrefs } from "#/prefs/index"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import { computed, For } from "gnim"
import { useDonatorList } from "./useDonatorList"

export default function DonatorsGroup() {
  const { gettext: t } = usePrefs()
  const { refetch, isInitial, loading, error, donators } = useDonatorList()
  const noDonators = computed(
    () => !isInitial() && !loading() && !error() && donators().length === 0,
  )

  const description = computed(() => {
    if (!isInitial()) return t("Fetch the list of donators from GitHub")
    if (noDonators())
      return t(
        "There have been no donations yet. Be the first one to appear on this list!",
      )
    return t("A huge thank you to these people who have supported Gnofi!")
  })

  return (
    <Adw.PreferencesGroup title={t("Donators")} description={description}>
      <Gtk.Box slot="header-suffix" valign={Gtk.Align.CENTER} spacing={8}>
        <Adw.Spinner visible={loading} />
        <Gtk.Button
          class="flat"
          sensitive={loading.as((l) => !l)}
          tooltipText={import.meta.DONATORS_LIST_URL}
          onClicked={refetch}
        >
          <Adw.ButtonContent
            iconName={isInitial.as((l) =>
              l ? "folder-download-symbolic" : "view-refresh-symbolic",
            )}
            label={isInitial.as((l) => (l ? t("Load") : t("Refresh")))}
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
