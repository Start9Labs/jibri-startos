import { mkdir } from 'node:fs/promises'
import { connect as tcpConnect } from 'node:net'
import { FileHelper, T, z } from '@start9labs/start-sdk'
import {
  decodeRecorderConnection,
  jibriBreweryMuc,
  jibriRecorderUser,
  jibriXmppUser,
  recorderCredentialsFile,
  recorderPublicSubpath,
  uiHostId,
  uiPort,
  xmppConfig,
  xmppHiddenDomain,
  xmppHostId,
  xmppPort,
} from 'jitsi-startos/startos/utils'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  chromeDefaultFlags,
  httpApiPort,
  sharedVolumeMount,
  xmppCertPath,
} from './utils'

const jitsiPublic = sdk.volumes.mnt.subpath('jitsi-recorder')
const jitsiCredentials = FileHelper.json(
  `${jitsiPublic}/${recorderCredentialsFile}`,
  z.looseObject({
    xmppPassword: z.string(),
    recorderPassword: z.string(),
    certSha256: z.string(),
  }),
)
let mountedFor: string | null = null

type Target = {
  xmppServer: string
  publicUrl: string
  xmppPassword: string
  recorderPassword: string
  certSha256: string
  webCaSpki: string | null
}

// The first of a remote Jitsi's addresses that answers, so a Jibri on a
// network that reaches only some of them still connects.
async function firstReachable(servers: string[]): Promise<string | null> {
  for (const server of servers) {
    const i = server.lastIndexOf(':')
    const ok = await new Promise<boolean>((resolve) => {
      const s = tcpConnect({
        host: server.slice(0, i),
        port: Number(server.slice(i + 1)),
        timeout: 3000,
      })
      s.once('connect', () => (s.destroy(), resolve(true)))
      s.once('timeout', () => (s.destroy(), resolve(false)))
      s.once('error', () => resolve(false))
    })
    if (ok) return server
  }
  return null
}

async function localTarget(effects: T.Effects): Promise<Target | string> {
  const hasPublic = await sdk
    .getServiceManifest(
      effects,
      'jitsi',
      (m) => !!m?.volumes.includes('public'),
    )
    .const()
  const xmppServer = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'jitsi',
      hostId: xmppHostId,
      internalPort: xmppPort,
    })
    .const()
  const web = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'jitsi',
      hostId: uiHostId,
      internalPort: uiPort,
      ssl: false,
    })
    .const()
  if (!hasPublic) {
    mountedFor = null
    return i18n('Update Jitsi Meet to a version that supports Jibri.')
  }
  if (!xmppServer || !web) {
    mountedFor = null
    return i18n('Turn on Recording in Jitsi Meet.')
  }
  if (mountedFor !== xmppServer) {
    await mkdir(jitsiPublic, { recursive: true })
    await sdk.mount(effects, {
      location: jitsiPublic,
      target: {
        packageId: 'jitsi',
        volumeId: 'public',
        subpath: recorderPublicSubpath,
        readonly: true,
        idmap: [],
      },
    })
    mountedFor = xmppServer
  }
  const creds = await jitsiCredentials.read().const(effects)
  if (!creds) return i18n('Turn on Recording in Jitsi Meet.')
  return {
    xmppServer,
    publicUrl: `http://${web}`,
    ...creds,
    webCaSpki: null,
  }
}

async function remoteTarget(connection: string): Promise<Target | string> {
  const c = decodeRecorderConnection(connection)
  const xmppServer = await firstReachable(c.xmppServers)
  if (!xmppServer)
    return i18n(
      'None of the Jitsi Meet server addresses in the connection string answer. Check that both servers are on the same network.',
    )
  if (!c.publicUrls.length)
    return i18n('The connection string has no address for meetings.')
  // Meetings open at the address the XMPP connection reached, when Jitsi Meet
  // serves its Web UI there.
  const host = xmppServer.slice(0, xmppServer.lastIndexOf(':'))
  return {
    xmppServer,
    publicUrl:
      c.publicUrls.find((u) => new URL(u).hostname === host) ?? c.publicUrls[0],
    xmppPassword: c.xmppPassword,
    recorderPassword: c.recorderPassword,
    certSha256: c.certSha256,
    webCaSpki: c.webCaSpki ?? null,
  }
}

export const main = sdk.setupMain(async ({ effects }) => {
  const store = await storeJson.read().const(effects)
  if (!store?.jitsi) throw new Error(i18n('Run Connect to Jitsi first.'))

  // .const() restarts Jibri when its grant is revoked, changes access or
  // availability, or the volume is renamed.
  const grant = (await sdk.getSharedVolumes(effects).const()).find(
    (g) => g.id === store.recordingsVolume,
  )

  const target = !grant
    ? i18n(
        'Jibri no longer has the shared volume chosen in Recordings Folder. Grant it again, or choose another.',
      )
    : grant.readonly
      ? i18n(
          'Jibri has read-only access to ${volume}. Grant it read and write access.',
          { volume: grant.name },
        )
      : grant.availability === 'unavailable'
        ? i18n('The shared volume ${volume} is not available.', {
            volume: grant.name,
          })
        : store.jitsi === 'local'
          ? await localTarget(effects)
          : await remoteTarget(store.connection ?? '')

  if (typeof target === 'string' || !grant) {
    const message = typeof target === 'string' ? target : ''
    return sdk.Daemons.of(effects).addHealthCheck('jitsi', {
      ready: {
        display: i18n('Jitsi Meet'),
        fn: () => ({ result: 'failure', message }),
      },
      requires: [],
    })
  }

  const jibri = await sdk.SubContainer.of(
    effects,
    { imageId: 'jibri' },
    sdk.Mounts.of().mountSharedVolume({
      id: grant.id,
      mountpoint: sharedVolumeMount,
      readonly: false,
    }),
    'jibri',
  )

  // Jibri's default logging writes both passwords at start-up, and the
  // browser driver's log every recorder login; the image's own files are
  // edited in this rootfs, and a count that does not match means the image
  // changed under us.
  await jibri.execFail(
    [
      'sh',
      '-c',
      [
        'set -eu',
        `sed -i -E -e 's/^(java\\.util\\.logging\\.(File|Console)Handler\\.level) = .*/\\1 = INFO/' -e 's/^(org\\.jitsi\\.jibri\\.selenium\\.util\\.BrowserFileHandler\\.level) = .*/\\1 = OFF/' /defaults/logging.properties`,
        `sed -i -E 's#-Dwebdriver\\.chrome\\.logfile=[^ ]+#-Dwebdriver.chrome.logfile=/dev/null#' /etc/s6-overlay/scripts/jibri`,
        `[ "$(grep -c -E '^(java\\.util\\.logging\\.(File|Console)Handler\\.level = INFO|org\\.jitsi\\.jibri\\.selenium\\.util\\.BrowserFileHandler\\.level = OFF)$' /defaults/logging.properties)" = 3 ]`,
        `grep -q -- '-Dwebdriver.chrome.logfile=/dev/null ' /etc/s6-overlay/scripts/jibri`,
      ].join('\n'),
    ],
    { user: 'root' },
  )

  // Jibri checks Prosody's certificate against its trust store and the auth
  // domain's name; the certificate is fetched here and kept only if it is the
  // one Jitsi Meet published.
  const i = target.xmppServer.lastIndexOf(':')
  const fetched = await jibri.exec(
    [
      'sh',
      '-c',
      `openssl s_client -connect "$1" -starttls xmpp -xmpphost '${xmppConfig.XMPP_AUTH_DOMAIN}' </dev/null 2>/dev/null | openssl x509 > /tmp/xmpp.crt && openssl x509 -in /tmp/xmpp.crt -noout -fingerprint -sha256`,
      'fetch',
      `${target.xmppServer.slice(0, i)}:${target.xmppServer.slice(i + 1)}`,
    ],
    { user: 'root' },
  )
  const fingerprint = String(fetched.stdout).split('=')[1]?.trim()
  if (fetched.exitCode !== 0 || !fingerprint)
    throw new Error(
      i18n('Cannot reach Jitsi Meet at ${address}.', {
        address: target.xmppServer,
      }),
    )
  if (fingerprint.toUpperCase() !== target.certSha256.toUpperCase())
    throw new Error(
      i18n(
        "Jitsi Meet's certificate does not match the one it published. Get new connection details from Jitsi Meet.",
      ),
    )
  await jibri.execFail(['mv', '/tmp/xmpp.crt', xmppCertPath], { user: 'root' })

  return sdk.Daemons.of(effects).addDaemon('jibri', {
    subcontainer: jibri,
    exec: {
      command: sdk.useEntrypoint(),
      runAsInit: true,
      env: {
        DISPLAY: ':0',
        JIBRI_INSTANCE_ID: store.instanceId,
        XMPP_SERVER: target.xmppServer,
        XMPP_DOMAIN: xmppConfig.XMPP_DOMAIN,
        XMPP_AUTH_DOMAIN: xmppConfig.XMPP_AUTH_DOMAIN,
        XMPP_INTERNAL_MUC_DOMAIN: xmppConfig.XMPP_INTERNAL_MUC_DOMAIN,
        XMPP_MUC_DOMAIN: xmppConfig.XMPP_MUC_DOMAIN,
        XMPP_HIDDEN_DOMAIN: xmppHiddenDomain,
        JIBRI_BREWERY_MUC: jibriBreweryMuc,
        JIBRI_XMPP_USER: jibriXmppUser,
        JIBRI_XMPP_PASSWORD: target.xmppPassword,
        JIBRI_RECORDER_USER: jibriRecorderUser,
        JIBRI_RECORDER_PASSWORD: target.recorderPassword,
        // The image creates it and makes it Jibri's own.
        JIBRI_RECORDING_DIR: `${sharedVolumeMount}/${store.recordingsFolder}`,
        PUBLIC_URL: target.publicUrl,
        XMPP_TRUST_ALL_CERTS: 'false',
        CHROMIUM_FLAGS: [
          ...chromeDefaultFlags,
          // The bridge address of a Jitsi on this server is plain HTTP.
          ...(target.publicUrl.startsWith('http://')
            ? [`--unsafely-treat-insecure-origin-as-secure=${target.publicUrl}`]
            : []),
          // A Jitsi on another server's LAN address carries a certificate
          // from that server's root CA, which Jitsi Meet pinned here.
          ...(target.webCaSpki
            ? [`--ignore-certificate-errors-spki-list=${target.webCaSpki}`]
            : []),
        ].join(','),
      },
    },
    ready: {
      display: i18n('Recorder'),
      gracePeriod: 60_000,
      fn: async () => {
        const res = await fetch(
          `http://127.0.0.1:${httpApiPort}/jibri/api/v1.0/health`,
        ).catch(() => null)
        const body = res?.ok ? await res.json().catch(() => null) : null
        const status = body?.status
        if (status?.health?.healthStatus !== 'HEALTHY')
          return {
            result: 'starting',
            message: i18n('Jibri is connecting to Jitsi Meet'),
          }
        return {
          result: 'success',
          message:
            status.busyStatus === 'BUSY'
              ? i18n('Recording or streaming a meeting')
              : i18n('Ready to record'),
        }
      },
    },
    requires: [],
  })
})
