#!/bin/sh
# Build Kanban.app, swap it into /Applications and relaunch it.
set -e
cd "$(dirname "$0")/.."
npx tauri build --bundles app
osascript -e 'if application "Kanban" is running then tell application "Kanban" to quit'
while pgrep -xq kanban; do sleep 0.2; done
rm -rf /Applications/Kanban.app
ditto src-tauri/target/release/bundle/macos/Kanban.app /Applications/Kanban.app
open /Applications/Kanban.app
