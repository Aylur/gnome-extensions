#!/usr/bin/env nu

use ../script.nu

def "main build" [] {
    rm -rf dist build

    script rolldown
    cp metadata.json dist
    script format-dist
}

def "main types" [] {
    script types
}

def "main install" [] {
    let bindir = $"($env.HOME)/.local/bin"

    script install

    cp build/gnome-eval $bindir
    chmod +x $"($bindir)/gnome-eval"
}

def "main dev" [] {
    main build
    main install
    script run-shell
}

def main [] {
    nu $nu.current-exe --help
}
