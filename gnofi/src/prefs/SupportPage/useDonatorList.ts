import { usePrefs } from "#prefs/index"
import Gio from "gi://Gio?version=2.0"
import GLib from "gi://GLib"
import { createState } from "gnim"
import { fetch } from "gnim/fetch"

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
    file.get_parent()?.make_directory_with_parents(null)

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
  const { logger } = usePrefs()

  const disk = Gio.file_new_build_filenamev([
    GLib.get_user_cache_dir(),
    "gnofi",
    "donators.json",
  ])

  const [isInitial, setIsInitial] = createState(false)
  const [loading, setLoading] = createState(false)
  const [error, setError] = createState("")
  const [donators, setDonators] = createState<Donator[]>([])

  function refetch() {
    setLoading(true)
    setError("")

    void fetch(import.meta.DONATORS_LIST_URL)
      .then(async (res) => {
        if (res.status !== 200) throw Error(res.statusText)
        const list = validate(await res.json())
        await replaceContents(disk, JSON.stringify(list))
        setIsInitial(true)
        setDonators(list)
      })
      .catch((err) => setError(`${err}`))
      .finally(() => setLoading(false))
  }

  readFile(disk)
    .then((content) => {
      setDonators(validate(content))
      setIsInitial(true)
    })
    .catch(logger.error)

  return { refetch, isInitial, loading, error, donators }
}
