import Adw from "gi://Adw"
import Gtk from "gi://Gtk"
import { onCleanup, type CCProps } from "gnim"

export default function Spinner(
  props: Omit<CCProps<Gtk.Widget>, "ref" | "construct"> & { slot?: string },
) {
  return Adw.MINOR_VERSION >= 6 ? (
    <Adw.Spinner {...props} />
  ) : (
    <Gtk.Spinner
      ref={(self) => {
        self.start()
        onCleanup(() => self.stop())
      }}
      {...props}
    />
  )
}
