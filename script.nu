const ROOT = path self | path dirname

export def uuid [] {
    open metadata.json | get uuid
}

export def extdir [] {
    $"($env.HOME)/.local/share/gnome-shell/extensions/(uuid)"
}

# apply eslint stylistic rules and prettier to dist/ to make it easier to review
export def format-dist [] {
    with-env { ESLINT_FLAGS: "unstable_native_nodejs_ts_config" } {||
        ^$"($ROOT)/node_modules/.bin/eslint" --fix --config $"($ROOT)/eslint.dist.ts" dist
        ^$"($ROOT)/node_modules/.bin/prettier" --write dist --ignore-path /dev/null --with-node-modules
    }
}

# generate type definitions from gir files
export def types [] {
    mkdir .gnim

    let gir_root = "node_modules/@gnim-js/gnome-shell/gir-1.0"
    let latest_ver = open metadata.json
        | get shell-version
        | where { |v| $"($gir_root)/gnome($v)" | path exists }
        | last
    let gnome_gir = $"($gir_root)/gnome($latest_ver)"

    flatpak run --command=cp --filesystem=home org.gnome.Sdk -r /usr/share/gir-1.0 ./.gnim/girs
    gnim types -d $gnome_gir -d ./.gnim/girs --alias -i Gtk-3.0 -i Gdk-3.0
}

# move dist/ into the local extensions directory
export def install [] {
    let path = extdir

    rm -rf $path
    cp -r dist $path
    rm -rf dist
}

export def run-shell [] {
    dbus-run-session gnome-shell --devkit --wayland
}

export def gettext [] {
    mkdir po

    let files = git ls-files "*.ts" "*.tsx" | split row "\n"

    (xgettext ...$files
        --from-code=UTF-8
        --output="po/messages.pot"
        --language=JavaScript
        --keyword=p:1c,2
        --keyword=t
        --keyword=n:1,2
    )
}

# zip dist/ into an installable extension archive
export def pack [] {
    let uuid = uuid
    rm dist/schemas/*.compiled
    cd dist
    ^zip -r $"../($uuid).shell-extension.zip" .
}

# bundle with the extension's rolldown.config.ts using the root rolldown
export def rolldown [] {
    ^$"($ROOT)/node_modules/.bin/rolldown" --config rolldown.config.ts
}
