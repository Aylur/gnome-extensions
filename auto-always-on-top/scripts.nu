#!/usr/bin/env nu

let UUID = open metadata.json | get uuid

def "main build" [] {
    rm -rf dist

    (rolldown
        extension.ts
        prefs.ts
        --dir=dist
        --format=esm
        --sourcemap=inline
        --transform.decorator.emit-decorator-metadata
        --preserve-modules
    )

    gnim schemas src -o dist/schemas --compile
    cp metadata.json dist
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
