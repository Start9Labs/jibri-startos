# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Mount the recordings volume at `/srv/recordings`, never under a package volume.** A folder created inside a persistent volume survives starts and would catch writes meant for the shared volume.
- **Keep `CHROMIUM_FLAGS` starting with `chromeDefaultFlags`.** Setting the variable replaces the image's default flags rather than adding to them.
- **The connection-string format, the credentials file and Jitsi Meet's host ids come from `jitsi-startos/startos/utils`.** Change them there, and ship both packages together.
