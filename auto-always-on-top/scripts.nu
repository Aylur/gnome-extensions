#!/usr/bin/env nu

use ../script.nu

def "main build" [] {
    rm -rf dist

    script rolldown

    gnim schemas src -o dist/schemas --compile
    cp metadata.json dist

    script format-dist
}

def "main types" [] {
    script types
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
    main build
    script pack
}

def main [] {
    nu $nu.current-exe --help
}
