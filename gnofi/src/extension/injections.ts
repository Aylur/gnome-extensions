import Meta from "gi://Meta"
import Shell from "gi://Shell"
import Clutter from "gi://Clutter"
import { InjectionManager } from "resource:///org/gnome/shell/extensions/extension.js"
import { overview, wm, layoutManager } from "resource:///org/gnome/shell/ui/main.js"
import { useExtension } from "./index"
import { bind, connectSignal, effect, onCleanup, untrack } from "gnim"
import { AppPickerSchema } from "#schema"
import type GLib from "gi://GLib"

function useReplaceOverviewSearch() {
  const { gnofi, settings } = useExtension()
  const { replaceOverviewSearch: enable } = settings
  const injectionManager = new InjectionManager()
  const searchControllerPrototype = overview.searchController.constructor.prototype
  const entryContainer = overview.searchEntry.get_parent()!
  const entryVisibility = entryContainer.visible

  if (!("startSearch" in searchControllerPrototype)) {
    return // TODO: support GNOME >= 51
  }

  function replace() {
    entryContainer.visible = false
    entryContainer.height = 0
    injectionManager.overrideMethod(searchControllerPrototype, "startSearch", () => {
      return function (e) {
        const event = e as Clutter.Event
        gnofi.open("")
        gnofi.text = String.fromCharCode(event.get_key_symbol())
      }
    })
  }

  function disable() {
    entryContainer.visible = entryVisibility
    entryContainer.height = -1
    injectionManager.restoreMethod(searchControllerPrototype, "startSearch")
  }

  effect(() => {
    if (enable()) {
      replace()
    } else {
      disable()
    }
  })

  onCleanup(() => {
    disable()
  })
}

function useHotkey() {
  const { gnofi, extension } = useExtension()

  wm.addKeybinding(
    "window-hotkey",
    extension.getSettings(),
    Meta.KeyBindingFlags.NONE,
    Shell.ActionMode.NORMAL | Shell.ActionMode.POPUP | Shell.ActionMode.OVERVIEW,
    () => {
      const w: Meta.Window | null = global.display.get_focus_window()
      if (w && w.is_fullscreen() && w.showing_on_its_workspace()) {
        return
      }

      gnofi.open("")
    },
  )

  onCleanup(() => {
    wm.removeKeybinding("window-hotkey")
  })
}

function useOpenAtStartup() {
  const { gnofi, settings } = useExtension()
  const { openAtStartup } = settings

  let source: GLib.Source | null = null

  connectSignal(layoutManager, "startup-complete", () => {
    if (openAtStartup()) {
      source = setTimeout(() => {
        gnofi.open("")
        source = null
      })
    }
  })

  onCleanup(() => {
    if (source) {
      clearTimeout(source)
      source = null
    }
  })
}

function useCloseOnWorkspaceChange() {
  const { gnofi } = useExtension()

  connectSignal(global.workspaceManager, "active-workspace-changed", () => {
    gnofi.close()
  })
}

function useCloseOnOverviewChange() {
  const { gnofi } = useExtension()

  const ids = [
    overview.connect("hiding", () => gnofi.close()),
    overview.connect("showing", () => gnofi.close()),
  ]

  onCleanup(() => {
    for (const id of ids) {
      overview.disconnect(id)
    }
  })
}

function useCloseOnPickerClose() {
  const { settings, gnofi } = useExtension()
  const { closeOverview } = settings
  const isOpen = bind(gnofi, "is-open")

  effect(() => {
    if (!isOpen() && untrack(closeOverview)) {
      overview.hide()
    }
  })
}

function useEnsureAppPicker() {
  const { gettext: t, settings } = useExtension()
  const { searchPickers, setSearchPickers } = settings

  effect(() => {
    if (searchPickers().length === 0) {
      const picker = AppPickerSchema.create({
        name: t("Search applications"),
      })

      setSearchPickers([picker])
    }
  })
}

export default function Injections() {
  useReplaceOverviewSearch()
  useHotkey()
  useOpenAtStartup()
  useCloseOnPickerClose()
  useCloseOnWorkspaceChange()
  useCloseOnOverviewChange()
  useEnsureAppPicker()
  return null
}
