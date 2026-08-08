#!/usr/bin/env nu

let UUID = open metadata.json | get uuid

def "main types" [] {
    mkdir .gnim

    let latest_ver = open metadata.json | get shell-version | last
    let gnome_gir = $"node_modules/@gnim-js/gnome-shell/gir-1.0/gnome($latest_ver)"
    flatpak run --command=cp --filesystem=home org.gnome.Sdk -r /usr/share/gir-1.0 ./.gnim/girs

    gnim types -d $gnome_gir -d ./.gnim/girs --alias -i Gtk-3.0 -i Gdk-3.0
}

def "main install" [] {
    let local = $"($env.HOME)/.local"
    let extdir = $"($local)/share/gnome-shell/extensions/($UUID)"
    let bindir = $"($local)/bin"

    rm -rf $extdir

    (./node_modules/.bin/rolldown
        extension.ts
        --file=$"($extdir)/extension.js"
        --format=esm
        --sourcemap=inline
        --transform.decorator.emit-decorator-metadata
    )

    (./node_modules/.bin/rolldown
        src/client.ts
        --file=$"($bindir)/gnome-eval"
        --format=esm
        --sourcemap=inline
        --transform.decorator.emit-decorator-metadata
    )

    cp metadata.json $extdir
    chmod +x $"($bindir)/gnome-eval"
}

def "main dev" [] {
    main install
    dbus-run-session gnome-shell --devkit --wayland
}

def main [] {
    nu $nu.current-exe --help
}
