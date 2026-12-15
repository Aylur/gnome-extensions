import ButtonRow from "#/prefs/components/ButtonRow"
import { usePrefs } from "#/prefs/index"
import { openUri } from "#/prefs/utils"
import Adw from "gi://Adw"
import Gio from "gi://Gio"
import Gtk from "gi://Gtk"
import ChangelogPage from "./ChangelogPage"
import LicensePage from "./LicensePage"
import SendMessageDialog from "./SendMessageDialog"

export default function AboutPage() {
  const { settings, toast, gettext: t, openDialog, prefs } = usePrefs()

  function toggleHiddenOptions() {
    const shown = !settings.showHiddenOptions()
    settings.setShowHiddenOptions(shown)

    toast(
      shown
        ? t("Advanced options are now visible")
        : t("Advanced options are now hidden"),
    )
  }

  const versionLabel = import.meta.DEVEL
    ? t('Development version "%s"').format(import.meta.VERSION)
    : t("Version %s").format(import.meta.VERSION)

  return (
    <Adw.PreferencesPage name="about" title={t("About")} iconName="help-about-symbolic">
      <Adw.PreferencesGroup>
        <Gtk.Box halign={Gtk.Align.CENTER} orientation={Gtk.Orientation.VERTICAL}>
          <Gtk.Image
            pixelSize={158}
            marginBottom={6}
            gicon={Gio.FileIcon.new(
              Gio.File.new_build_filenamev([prefs.path, "gnofi.svg"]),
            )}
          />
          <Gtk.Label class="title-1" label={t("Gnofi")} />
          <Gtk.Label
            wrap
            halign={Gtk.Align.CENTER}
            label={t("An extensible launcher, picker, search and command palette")}
          />
          <Gtk.Button
            class="pill"
            marginTop={12}
            halign={Gtk.Align.CENTER}
            css="padding: 3px 18px; color: var(--accent-color);"
            tooltipText={t("Toggle Hidden Options")}
            label={versionLabel}
            onClicked={toggleHiddenOptions}
          />
        </Gtk.Box>
      </Adw.PreferencesGroup>

      <Adw.PreferencesGroup>
        <Adw.ActionRow
          title={t("Report an Issue")}
          subtitle={t("Or request a feature")}
          activatable
          tooltipText={import.meta.BUGS_URL}
          onActivated={() => openUri(import.meta.BUGS_URL)}
        >
          <Gtk.Image slot="prefix" pixelSize={24} iconName="github-symbolic" />
          <Gtk.Image iconName="adw-external-link-symbolic" />
        </Adw.ActionRow>

        <Adw.ActionRow
          title={t("Source Code")}
          subtitle={t("Don't forget to leave a star on the repo")}
          activatable
          tooltipText={import.meta.GIT_URL}
          onActivated={() => openUri(import.meta.GIT_URL)}
        >
          <Gtk.Image slot="prefix" pixelSize={24} iconName="git-symbolic" />
          <Gtk.Image iconName="adw-external-link-symbolic" />
        </Adw.ActionRow>

        <Adw.ActionRow
          title={t("Legal")}
          subtitle={t("Licensed under the GNU GPL v3.0")}
          activatable
          onActivated={() => openDialog(LicensePage)}
        >
          <Gtk.Image slot="prefix" pixelSize={24} iconName="x-office-document-symbolic" />
          <Gtk.Image iconName="chevron-right-symbolic" />
        </Adw.ActionRow>

        <Adw.ActionRow
          title={t("Changelog")}
          subtitle={t("See what's new and what changed")}
          activatable
          onActivated={() => openDialog(ChangelogPage)}
        >
          <Gtk.Image slot="prefix" pixelSize={24} iconName="view-list-bullet-symbolic" />
          <Gtk.Image iconName="chevron-right-symbolic" />
        </Adw.ActionRow>
      </Adw.PreferencesGroup>

      <Adw.PreferencesGroup
        title={t("Leave Feedback")}
        description={t("Feel free to leave a message, it will land right in my mailbox.")}
      >
        <ButtonRow
          startIconName="mail-unread-symbolic"
          title={t("Send a direct message")}
          onActivated={() => openDialog(SendMessageDialog)}
        />
      </Adw.PreferencesGroup>
      {/* TODO: list of other extensions */}
    </Adw.PreferencesPage>
  )
}
