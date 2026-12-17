import { kofiIcon, paypalIcon } from "#/prefs/data"
import type { DialogComponent, DialogProps } from "#/prefs/dialog"
import { usePrefs } from "#/prefs/index"
import { openUri } from "#/prefs/utils"
import Adw from "gi://Adw"
import Gtk from "gi://Gtk"

const github = "https://github.com/sponsors/aylur"
const kofi = "https://ko-fi.com/aylur"
const paypal = "https://paypal.me/KristofDemeter"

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

export default function SupportGroup() {
  const { gettext: t, openDialog } = usePrefs()

  return (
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
        <Gtk.Image slot="prefix" pixelSize={24} gicon={kofiIcon()} />
        <Gtk.Image iconName="adw-external-link-symbolic" />
      </Adw.ActionRow>
      <Adw.ActionRow
        title={t("Donate via PayPal")}
        activatable
        tooltipText={paypal}
        onActivated={() => openDialog(donateAlert(paypal))}
      >
        <Gtk.Image slot="prefix" pixelSize={24} gicon={paypalIcon()} />
        <Gtk.Image iconName="adw-external-link-symbolic" />
      </Adw.ActionRow>
    </Adw.PreferencesGroup>
  )
}
