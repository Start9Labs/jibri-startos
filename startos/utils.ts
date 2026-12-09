import { utils } from '@start9labs/start-sdk'

// Jibri's own HTTP API, which the image binds to 127.0.0.1.
export const httpApiPort = 2222

// Inside the jibri subcontainer: the granted shared volume, on the
// subcontainer's own filesystem rather than a package volume.
export const sharedVolumeMount = '/srv/recordings'
// A single folder name: no slash, and not . or ..
export const folderPattern = '^(?!\\.{1,2}$)[^/\\\\]{1,64}$'
export const xmppCertPath = '/usr/local/share/ca-certificates/jitsi-xmpp.crt'

export function newInstanceId() {
  return `jibri-${utils.getDefaultString({ charset: 'a-z,0-9', len: 8 })}`
}

// Chrome's flags as the image sets them by default, which CHROMIUM_FLAGS
// replaces; the template appends --no-sandbox and --disable-infobars.
export const chromeDefaultFlags = [
  '--use-fake-ui-for-media-stream',
  '--start-maximized',
  '--kiosk',
  '--enabled',
  '--autoplay-policy=no-user-gesture-required',
]
