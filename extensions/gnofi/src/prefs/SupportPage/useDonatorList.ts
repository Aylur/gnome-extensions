import { usePrefs } from "#/prefs/index"
import Gio from "gi://Gio"
import GLib from "gi://GLib"
import Soup from "gi://Soup"
import { createState, onCleanup } from "gnim"

type Donator = {
  image?: string
  name: string
  amount: string
  message?: string
}

function isValidUri(uri: string) {
  try {
    GLib.uri_parse(uri, GLib.UriFlags.NONE)
    return true
  } catch {
    return false
  }
}

function validate(res: unknown): Array<Donator> {
  if (!Array.isArray(res)) return []

  return res.filter((d) => {
    if ("image" in d && (typeof d.image !== "string" || !isValidUri(d.image)))
      return false
    if ("recurrence" in d && typeof d.recurrence !== "string") return false
    return (
      "name" in d &&
      typeof d.name === "string" &&
      "amount" in d &&
      typeof d.amount === "string"
    )
  })
}

async function readFile(file: Gio.File) {
  const decoder = new TextDecoder()

  return new Promise<string>((resolve, reject) => {
    file.load_contents_async(null, (_, res) => {
      try {
        const [success, bytes] = file.load_contents_finish(res)
        if (success) {
          resolve(decoder.decode(bytes))
        } else {
          const path = typeof file === "string" ? file : file.get_path()
          reject(Error(`reading file ${path} was unsuccessful`))
        }
      } catch (error) {
        reject(error)
      }
    })
  })
}

async function replaceContents(file: Gio.File, content: string) {
  const encoder = new TextEncoder()

  return new Promise<boolean>((resolve, reject) => {
    const parent = file.get_parent()
    if (!parent?.query_exists(null)) {
      file.get_parent()?.make_directory_with_parents(null)
    }

    file.replace_contents_async(
      encoder.encode(content),
      null,
      false,
      Gio.FileCreateFlags.REPLACE_DESTINATION,
      null,
      (_, res) => {
        try {
          const [success] = file.replace_contents_finish(res)
          resolve(success)
        } catch (error) {
          reject(error)
        }
      },
    )
  })
}

export function useDonatorList() {
  const { logger, soup } = usePrefs()
  const cancellable = new Gio.Cancellable()
  const decoder = new TextDecoder()

  const disk = Gio.file_new_build_filenamev([
    GLib.get_user_cache_dir(),
    "gnofi",
    "donators.json",
  ])

  const [isOnDisk, setIsOnDisk] = createState(false)
  const [loading, setLoading] = createState(false)
  const [error, setError] = createState("")
  const [donators, setDonators] = createState<Donator[]>([])

  function refetch() {
    setLoading(true)
    setError("")

    soup.send_and_read_async(
      Soup.Message.new("GET", import.meta.DONATORS_LIST_URL)!,
      GLib.PRIORITY_DEFAULT,
      cancellable,
      async (_, res) => {
        try {
          const bytes = soup.send_and_read_finish(res)
          const text = decoder.decode(bytes.toArray())
          const list = validate(JSON.parse(text))
          await replaceContents(disk, JSON.stringify(list))
          setIsOnDisk(true)
          setDonators(list)
        } catch (error) {
          if (Error.isError(error)) {
            if (!error.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED)) {
              setError(error.message)
              logError(error)
            }
          } else {
            setError(String(error))
            logger.error(error)
          }
        } finally {
          setLoading(false)
        }
      },
    )
  }

  readFile(disk)
    .then((content) => {
      setDonators(validate(content))
      setIsOnDisk(true)
    })
    .catch(logger.error)

  onCleanup(() => {
    cancellable.cancel()
  })

  return { refetch, isOnDisk, loading, error, donators }
}
