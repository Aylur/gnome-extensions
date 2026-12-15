import St from "gi://St"
import Clutter from "gi://Clutter"
import { useExtension } from "#/extension/index"
import { bind } from "gnim"

export default function Controls() {
  const { extension, gnofi } = useExtension()

  return (
    <St.BoxLayout styleClass="gnofi-controls-box">
      <St.Button
        styleClass="popup-menu-item"
        xExpand={false}
        xAlign={Clutter.ActorAlign.END}
        showOnSetParent={false}
        visible={bind(gnofi, "text").as(Boolean)}
        onButtonPressEvent={() => ((gnofi.text = ""), Clutter.EVENT_STOP)}
      >
        <St.Icon iconSize={16} iconName="edit-clear-symbolic" />
      </St.Button>
      <St.Button
        styleClass="popup-menu-item"
        onButtonPressEvent={() => {
          extension.openPreferences()
          gnofi.close()
          return Clutter.EVENT_STOP
        }}
      >
        <St.Icon iconSize={16} iconName="org.gnome.Settings-symbolic" />
      </St.Button>
    </St.BoxLayout>
  )
}
