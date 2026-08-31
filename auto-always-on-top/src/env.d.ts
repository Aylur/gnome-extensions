declare const global: import("gi://Shell").default.Global

declare module "resource:///org/gnome/shell/ui/main.js" {
  interface LookingGlass {
    close(): void
  }

  function createLookingGlass(): LookingGlass
}

declare module "resource:///org/gnome/shell/ui/lookingGlass.js" {
  import type { LookingGlass } from "resource:///org/gnome/shell/ui/main.js"
  import type GObject from "gi://GObject"
  import type Clutter from "gi://Clutter"

  class Inspector extends GObject.Object {
    $signals: GObject.Object.SignalSignatures & {
      closed(): void
      target(actor: Clutter.Actor): void
    }

    constructor(lg: LookingGlass)

    _close(): void
  }
}
