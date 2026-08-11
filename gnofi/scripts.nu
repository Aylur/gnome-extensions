#!/usr/bin/env nu

let UUID = open metadata.json | get uuid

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
        rolldown --config rolldown.config.ts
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
    # cp -r po/*.po dist/po

    $env.ESLINT_FLAGS = "unstable_native_nodejs_ts_config"
    eslint --fix --config eslint.dist.config.ts dist
    prettier --write dist --ignore-path /dev/null --with-node-modules
}

def "main types" [] {
    mkdir .gnim

    let latest_ver = open metadata.json | get shell-version | last
    let gnome_gir = $"node_modules/@gnim-js/gnome-shell/gir-1.0/gnome($latest_ver)"

    flatpak run --command=cp --filesystem=home org.gnome.Sdk -r /usr/share/gir-1.0 ./.gnim/girs
    gnim types -d $gnome_gir -d ./.gnim/girs --alias -i Gtk-3.0 -i Gdk-3.0
}

def "main install" [] {
    let path = $"($env.HOME)/.local/share/gnome-shell/extensions/($UUID)"

    rm -rf $path
    cp -r dist $path
    rm -rf dist
}

def "main dev" [] {
    main build
    main install
    dbus-run-session gnome-shell --devkit --wayland
}

def "main gettext" [] {
    mkdir po

    let files = git ls-files "*.ts" "*.tsx" | split row "\n"

    (xgettext ...$files
        --from-code=UTF-8
        --output=$"po/($UUID).pot"
        --language=JavaScript
        --keyword=p:1c,2
        --keyword=t
        --keyword=n:1,2
    )
}

def "main pack" [] {
    main build
    cd dist/
    ^zip -r $"($UUID).shell-extension.zip" .
}

def main [] {
    nu $nu.current-exe --help
}
