declare module "*.txt" {
  const text: string
  export default text
}

interface ImportMeta {
  DEVEL: string
  VERSION: string

  GIT_URL: string
  BUGS_URL: string
  EXAMPLES_URL: string
  DONATORS_LIST_URL: string
  DOCS_URL: string
}

interface String {
  toUpperCase<T extends string>(this: T): Uppercase<T>
  toLowerCase<T extends string>(this: T): Lowercase<T>

  // this is a gnome-shell injection
  format(...args: Array<string | number>): string
}
