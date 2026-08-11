import { useExtension } from "#extension/index"
import {
  AppPickerSchema,
  ExternalPickerSchema,
  PickerSchema,
  SearchPickerSchema,
} from "#schema"
import GioUnix from "gi://GioUnix"
import GLib from "gi://GLib"
import St from "gi://St"
import { bind, onCleanup } from "gnim"
import { SearchPicker } from "gnofi"
import type { PickerSchemaPair } from "."
import { AppPicker } from "./AppPicker"
import { PersistentExternalPicker } from "./PersistentExternalPicker"
import { TransientExternalPicker } from "./TransientExternalPicker"

function getAppIcon(appInfo?: GioUnix.DesktopAppInfo | null) {
  let icon = appInfo?.get_string("Icon")
  if (icon && !icon.endsWith("-symbolic")) icon += "-symbolic"

  const symbolic =
    icon &&
    St.IconTheme.new().lookup_icon(icon, 24, St.IconLookupFlags.FORCE_SYMBOLIC) &&
    icon

  return symbolic ?? icon ?? "system-search-symbolic"
}

export default function Picker(props: {
  schema: PickerSchema
  ref(pair: PickerSchemaPair | null): void
}) {
  const { ref, schema } = props
  const { id, name } = schema
  const { gettext: t, gnofi, logger, gnofiLogger } = useExtension()

  onCleanup(() => ref(null))

  if (schema instanceof AppPickerSchema) {
    return (
      <AppPicker
        ref={(picker) => ref({ picker, schema })}
        command={id}
        description={name}
        hint={t("Search for applications")}
        onActivate={() => gnofi.close()}
      />
    )
  }

  if (schema instanceof SearchPickerSchema) {
    return (
      <SearchPicker
        ref={(picker) => ref({ picker, schema })}
        command={id}
        description={name}
        hint={name}
        icon={getAppIcon(schema.appInfo)}
        onActivate={() => gnofi.close()}
        provider={schema}
        maxItems={bind(schema, "limit")}
      />
    )
  }

  if (schema instanceof ExternalPickerSchema) {
    function err(err: string) {
      logger.error(id, err)
      gnofiLogger.implementation.log(id, err, GLib.LogLevelFlags.LEVEL_ERROR)
    }

    function warn(warn: string) {
      logger.warn(id, warn)
      gnofiLogger.implementation.log(id, warn, GLib.LogLevelFlags.LEVEL_WARNING)
    }

    function log(log: string) {
      logger.log(id, log)
      gnofiLogger.implementation.log(id, log, GLib.LogLevelFlags.LEVEL_MESSAGE)
    }

    if (schema.type === "transient") {
      return (
        <TransientExternalPicker
          ref={(picker) => {
            onCleanup(() => picker.destroy())
            ref({ picker, schema })
          }}
          command={id}
          description={name}
          gnofi={gnofi}
          executable={schema.executable}
          onError={(_, e) => err(e)}
          onWarning={(_, w) => warn(w)}
          onLog={(_, m) => log(m)}
        />
      )
    }

    if (schema.type === "persistent") {
      return (
        <PersistentExternalPicker
          ref={(picker) => {
            onCleanup(() => picker.destroy())
            ref({ picker, schema })
          }}
          command={id}
          description={name}
          gnofi={gnofi}
          executable={schema.executable}
          onError={(_, e) => err(e)}
          onWarning={(_, w) => warn(w)}
          onLog={(_, m) => log(m)}
        />
      )
    }
  }

  logger.error(
    t("cannot instantiate Picker: unknown schema\n%s").format(
      GLib.Variant.new("a{sv}", schema.toVariant()).print(false),
    ),
  )
}
