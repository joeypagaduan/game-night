#!/usr/bin/env bash
# Game Night controller setup for the Steam Deck. Run it in Desktop Mode, in Konsole. No password needed, and safe to run again.
#  1. Adds "Game Night" controller layouts to Steam's templates.
#  2. Lets Chrome read the system's list of controllers (read-only).
main() {
  set -euo pipefail
  local site="${GAME_NIGHT_SITE:-https://joeypagaduan.github.io/game-night}/deck" dir="" d tmp f
  for d in "$HOME/.steam/steam/controller_base" "$HOME/.local/share/Steam/controller_base"; do if [ -d "$d" ]; then dir="$d/templates"; break; fi; done
  if [ -z "$dir" ]; then echo "Couldn't find Steam for this user. Run this on the Steam Deck, in Desktop Mode."; exit 1; fi
  tmp="$(mktemp -d)"; trap "rm -rf '$tmp'" EXIT
  for f in steamdeck ps4 ps5 ps5_edge; do
    curl -fsSL "$site/game_night_$f.vdf" -o "$tmp/game_night_$f.vdf"
    grep -q '"controller_mappings"' "$tmp/game_night_$f.vdf" || { echo "The download of $f looks wrong. Nothing was changed."; exit 1; }
  done
  mkdir -p "$dir"; cp "$tmp"/game_night_*.vdf "$dir/"; echo "✓ Controller layouts added"
  if command -v flatpak >/dev/null && flatpak info com.google.Chrome >/dev/null 2>&1; then
    flatpak override --user --filesystem=/run/udev:ro com.google.Chrome; echo "✓ Chrome can see controllers"
  else echo "• Chrome isn't installed from Discover, so that part was skipped"; fi
  echo; echo "Now restart the Deck, then choose the Game Night layout for each controller."
}
main
