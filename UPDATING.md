# Updating the upstream version

## Determining the upstream version

The pin is the `jibri` image's `dockerTag` in `startos/manifest/index.ts`, `ghcr.io/jitsi/jibri:stable-<build>[-<rev>]`. Track docker-jitsi-meet's releases, which tag every image the same way, and keep this pin on the same tag as the Jitsi Meet package's images:

```bash
gh release view -R jitsi/docker-jitsi-meet --json tagName -q .tagName
docker manifest inspect ghcr.io/jitsi/jibri:<tag> | jq -r '.manifests[].platform | "\(.os)/\(.architecture)"'
```

## Applying the bump

Change the tag in `startos/manifest/index.ts` and the version in `startos/versions/current.ts` to `2.0.<build>.<rev>:0` (`stable-11509-2` is `2.0.11509.2`).

Then check, in the new image, that what `startos/main.ts` edits is still there, since it refuses to start otherwise:

```bash
docker run --rm --entrypoint sh ghcr.io/jitsi/jibri:<tag> -c '
  grep -nE "^(java\.util\.logging\.(File|Console)Handler|org\.jitsi\.jibri\.selenium\.util\.BrowserFileHandler)\.level" /defaults/logging.properties
  grep -n "webdriver.chrome.logfile" /etc/s6-overlay/scripts/jibri
  grep -n "CHROMIUM_FLAGS" -A10 /defaults/jibri.conf'
```

Expect three logging levels, one `-Dwebdriver.chrome.logfile=…` followed by a space, and a `CHROMIUM_FLAGS` branch whose default flag list matches `chromeDefaultFlags` in `startos/utils.ts`.
