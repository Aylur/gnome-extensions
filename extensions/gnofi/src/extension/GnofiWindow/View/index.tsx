import Clutter from "gi://Clutter"
import St from "gi://St"
import DefaultPickerView from "./DefaultPickerView"
import HelpPickerView from "./HelpPickerView"
import CommandPickersView from "./CommandPickersView"
import { Context } from "./Context"

export default function View() {
  return (
    <Context>
      <St.BoxLayout xExpand orientation={Clutter.Orientation.VERTICAL}>
        <HelpPickerView />
        <DefaultPickerView />
        <CommandPickersView />
      </St.BoxLayout>
    </Context>
  )
}
