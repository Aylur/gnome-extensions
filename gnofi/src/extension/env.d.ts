// gnim does not provide gnome shell types.

declare const global: import("gi://Shell").default.Global

declare module "resource:///org/gnome/shell/ui/main.js" {
  import Gio from "gi://Gio"
  import GObject from "gi://GObject"
  import Meta from "gi://Meta"
  import Shell from "gi://Shell"
  import St from "gi://St"
  import Clutter from "gi://Clutter"
  import type { Button } from "resource:///org/gnome/shell/ui/panelMenu.js"

  interface WindowManager {
    addKeybinding(
      name: string,
      settings: Gio.Settings,
      flags: Meta.KeyBindingFlags,
      modes: Shell.ActionMode,
      handler: Meta.KeyHandlerFunc,
    ): number
    removeKeybinding(name: string): void
  }

  namespace LayoutManager {
    interface SignalSignatures extends GObject.Object.SignalSignatures {
      "startup-complete": () => void
    }
  }

  interface LayoutManager extends GObject.Object {
    $signals: LayoutManager.SignalSignatures
    modalDialogGroup: St.Widget
  }

  interface SearchController extends St.Widget {
    /** GNOME 48–50 only */
    startSearch?(event: Clutter.Event): void
  }

  /** Not a GObject: it's a `Signals.EventEmitter`. */
  interface Overview {
    readonly searchController: SearchController
    readonly searchEntry: St.Entry
    readonly visible: boolean
    hide(): void
    connect(signal: "hiding" | "showing", callback: (emitter: this) => void): number
    disconnect(id: number): void
  }

  interface Panel extends St.Widget {
    addToStatusArea<T extends Button>(
      role: string,
      indicator: T,
      position?: number,
      box?: "left" | "center" | "right",
    ): T
  }

  interface OsdWindowManager {
    /** GNOME 48 signature */
    show(
      monitorIndex: number,
      icon: Gio.Icon | null,
      label?: string | null,
      level?: number,
      maxLevel?: number,
    ): void
    /** GNOME 49+ signature */
    show(
      icon: Gio.Icon | null,
      label: string | null,
      levels: Record<number, { level?: number; maxLevel?: number }>,
    ): void
    /** GNOME 49+ */
    showOne?(
      monitorIndex: number,
      icon: Gio.Icon | null,
      label?: string | null,
      level?: number,
      maxLevel?: number,
    ): void
  }

  const modalCount: number
  const panel: Panel
  const wm: WindowManager
  const overview: Overview
  const layoutManager: LayoutManager
  const osdWindowManager: OsdWindowManager
}

declare module "resource:///org/gnome/shell/ui/panelMenu.js" {
  import St from "gi://St"
  import Clutter from "gi://Clutter"
  import { PopupDummyMenu, PopupMenu } from "resource:///org/gnome/shell/ui/popupMenu.js"

  namespace Button {
    interface SignalSignatures extends St.Widget.SignalSignatures {
      "menu-set": () => void
    }
  }

  class Button extends St.Widget {
    $signals: Button.SignalSignatures

    constructor(menuAlignment: number, nameText?: string, dontCreateMenu?: boolean)

    menu: PopupMenu | PopupDummyMenu | null
    /** GNOME 49+ only */
    _clickGesture?: Clutter.ClickGesture
  }
}

declare module "resource:///org/gnome/shell/ui/popupMenu.js" {
  import St from "gi://St"

  class PopupBaseMenuItem extends St.BoxLayout {}

  /** Not a GObject: it's a `Signals.EventEmitter`. */
  class PopupMenu {
    box: St.BoxLayout
    addMenuItem(menuItem: PopupBaseMenuItem, position?: number): void
  }

  /** Not a GObject: it's a `Signals.EventEmitter`. */
  class PopupDummyMenu {}
}

declare module "resource:///org/gnome/shell/ui/layout.js" {
  import Clutter from "gi://Clutter"

  namespace MonitorConstraint {
    interface ConstructorProps extends Clutter.Constraint.ConstructorProps {
      primary: boolean
      index: number
      workArea: boolean
    }
  }

  class MonitorConstraint extends Clutter.Constraint {
    constructor(props?: Partial<MonitorConstraint.ConstructorProps>)
    /** Setting to a value >= 0 sets `primary` to false. Range -1..64. */
    index: number
  }
}

// the augmentation has to target the exact module specifier the types were generated against.
declare module "gi://Clutter?version=18" {
  namespace GI {
    namespace Clutter {
      interface EaseParams {
        /** milliseconds; defaults to the actor's current easing duration */
        duration?: number
        /** milliseconds */
        delay?: number
        mode?: Clutter.AnimationMode
        /** Called only when the transition finishes normally. */
        onComplete?: () => void
        /** Called when the transition stops; `finished` is false if interrupted. */
        onStopped?: (finished: boolean) => void
      }

      interface Actor {
        ease(props: EaseParams & Record<string, unknown>): void
      }

      /** (Clutter 19) */
      interface Text {
        set_input_interceptor(interceptor: Actor | null): void
        get_input_interceptor(): Actor | null
      }
    }
  }
}
