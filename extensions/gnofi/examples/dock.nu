#!/usr/bin/env nu

let items = [
  firefox
  com.mitchellh.ghostty
  org.gnome.Nautilus
  org.gnome.Settings
  spotify
]

let settings = {
  margin: [4,0,0,0]
  gap: 6
  vertical: true
}

def Dock [] {
  $items | each {|item|
    [Button {
      style:"padding:12px"
      onClicked:$item
    }
      [Icon {
        iconName:$item
        iconSize:72
      }]
    ]
  }
}

mut state = "pre"

while $state != "exit" {
  match (head -n 1 | from json -s) {
    [action $payload] => {
      systemd-run --user gtk-launch $payload
      [close]
    }
    [exit] => {
      $state = "exit"
      [ignore]
    }
    _ => (match $state {
      "pre" => {
        $state = "post"
        [batch [
          [settings $settings]
          [result (Dock)]
        ]]
      }
      _ => [result (Dock)]
    })
  }
  | to json -r
  | print
}
