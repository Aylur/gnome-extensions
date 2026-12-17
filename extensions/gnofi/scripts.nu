#!/usr/bin/env nu

use ../../script.nu

def "main build" [--version: string] {
    rm -rf dist

    let devel = ($version | describe) == "nothing"

    let version = $version | default (try {
        git diff --quiet
        $"(git rev-parse --short HEAD)"
    } catch {
        "dirty"
    })

    with-env { GNOFI_VERSION: $version, GNOFI_DEVEL: $devel } {
        script rolldown
    }

    # rolldown does not support css
    (esbuild
        --bundle src/extension/stylesheet.css
        --outfile=dist/stylesheet.css
        --target=firefox116
    )

    gnim schemas src -o dist/schemas --compile
    cp metadata.json dist

    node docs/mdast.ts (cat docs/IPC.md) | from json | save dist/src/prefs/data/ipc-doc.json

    cp -r src/prefs/data dist/src/prefs
    rm dist/src/prefs/data/index.ts
    cp LICENSE.txt dist/src/prefs/data/LICENSE.txt

    cp -r src/gnofi.svg dist/gnofi.svg

    if ("po" | path exists) {
        cp -r po/*.po dist/po
    }

    script format-dist
}

def "main install" [] {
    script install
}

def "main dev" [] {
    main build
    script install
    script run-shell
}

def "main gettext" [] {
    script gettext
}

def "main pack" [] {
    main build --version (open metadata.json | get version-name)
    script pack
}

def main [] {
    nu $nu.current-exe --help
}
