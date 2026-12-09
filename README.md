<p align="center">
  <img src="icon.png" alt="Jibri Logo" width="21%">
</p>

# Jibri on StartOS

> Everything not listed in this document should behave the same as upstream
> Jibri. If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation
> section of `instructions.md` for links.

Jibri, the Jitsi Broadcasting Infrastructure, records and live-streams Jitsi Meet meetings: it joins a meeting as a hidden participant in a Chrome it drives itself, captures the screen and sound with ffmpeg, and writes an MP4 or sends an RTMP stream. This package wraps the [docker-jitsi-meet](https://github.com/jitsi/docker-jitsi-meet) Jibri image and pairs it with the Jitsi Meet package, on this server or another.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

One unmodified upstream image, `ghcr.io/jitsi/jibri`, run as a single `jibri` subcontainer under its own s6-overlay init (`runAsInit`). The image starts Xorg, a window manager, PulseAudio and Jibri itself; Chrome and ffmpeg run per recording. It needs no extra privileges: Chrome runs with `--no-sandbox`, audio goes through PulseAudio rather than a kernel loopback module, and the 2 GB of `/dev/shm` the image insists on is within what a StartOS subcontainer gets.

Before Jibri starts, `main` changes two of the image's files in the subcontainer's own filesystem, because by default Jibri writes both passwords to its logs: `/defaults/logging.properties` gets INFO levels and the browser log off, and the start script sends the browser driver's log to `/dev/null`. It then checks that both edits took, and refuses to start otherwise, so an image whose files moved fails visibly instead of logging passwords.

Each start also fetches Prosody's certificate over XMPP STARTTLS, compares its SHA-256 fingerprint with the one Jitsi Meet published, and installs it as Jibri's only trusted XMPP certificate (`XMPP_TRUST_ALL_CERTS=false`, `/usr/local/share/ca-certificates/jitsi-xmpp.crt`). A mismatch stops the start with an error naming Jitsi Meet.

## Volume and Data Layout

| Volume                                    | Mounted at                                                                              | Purpose                                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `main`                                    | not mounted into Jibri                                                                  | `store.json`                                                                                      |
| `mnt`                                     | Jitsi Meet's `public/recorder/` at `jitsi-recorder/`, in the package's own JS container | Jitsi Meet's recorder credentials, while Jibri records for the Jitsi Meet on this server          |
| shared volume chosen in Recordings Folder | `/srv/recordings`                                                                       | Recordings, in the chosen folder: one subfolder per recording holding the MP4 and `metadata.json` |

Jibri's own logs stay in the subcontainer's filesystem and are gone after a restart.

## File Models

| File                  | Format | Written by                                   | Notes                                                                                                                                                                                                           |
| --------------------- | ------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `store.json` (`main`) | JSON   | Install, Connect to Jitsi, Recordings Folder | `jitsi` (`local` or `remote`), `connection` (the pasted connection string), `recordingsVolume` (a shared volume's stable id), `recordingsFolder`, and `instanceId`, Jibri's name in the brewery, generated once |

The connection string is Jitsi Meet's: `jitsi-recorder:` and base64url JSON with Prosody's addresses, the Web UI's HTTPS addresses, both Jibri passwords, the XMPP certificate's SHA-256 fingerprint, and the SHA-256 of that server's root CA public key. A hand edit to `store.json` survives until the next action writes it.

## Dependencies

**Jitsi Meet**, optional, and required while Connect to Jitsi is set to Jitsi Meet on this server, at a version with Jibri support. Jibri reaches its Prosody at the bridge address of the `xmpp-multi` binding Jitsi Meet makes while Recording is on, opens meetings at the bridge address of its Web UI over plain HTTP (Chrome is told to treat that origin as secure), and reads its credentials from Jitsi Meet's `public` volume, read-only, never from its main volume. A new connection string or rotated passwords on the Jitsi Meet side restart Jibri onto them.

For a Jitsi Meet on another server there is no dependency: Jibri dials the first address in the connection string that accepts a TCP connection, opens meetings at the Web UI address on that same host (else the first one), and pins that server's root CA for the Web UI's certificate (`--ignore-certificate-errors-spki-list`).

## Network Access and Interfaces

None. Jibri only dials out: to Prosody's client port and the Web UI of Jitsi Meet, to the video bridge for media, and, for a live stream, to the RTMP address a moderator enters. Its HTTP API listens on 127.0.0.1 inside the container.

## Installation and First-Run Flow

Install raises two critical tasks, and Jibri does not start until both are done: Connect to Jitsi, and Recordings Folder. Recordings Folder offers only shared volumes the user has granted Jibri read and write access to. For the Jitsi Meet on this server, its own task then asks for Recording to be turned on there (see [Tasks](#tasks)). Once running, Jibri joins Jitsi Meet's brewery and waits; Jicofo hands it a recording or stream when a moderator starts one.

## Actions

### Connect to Jitsi

Chooses the Jitsi Meet Jibri records for: the one on this server, or one on another server by its connection string.

- **When:** at install, and whenever the other server's connection details change (rotated passwords, a replaced certificate, new addresses).
- **What it changes:** `jitsi` and `connection` in `store.json`. A string that does not decode as Jitsi Meet's is refused.
- **Cost:** restarts Jibri, which ends a recording in progress.
- **Repeat safety:** safe.

### Recordings Folder

Chooses the shared volume, by its stable id, and the folder in it that recordings go to.

- **When:** at install, and to move future recordings elsewhere. Earlier recordings stay where they are.
- **What it changes:** `recordingsVolume` and `recordingsFolder` in `store.json`. A volume Jibri holds read-only is refused; a folder name must be a single name without slashes. The folder is created at the next start if it does not exist, and the image makes it Jibri's own (`chown -R` of that folder only).
- **Cost:** restarts Jibri, which ends a recording in progress.
- **Repeat safety:** safe.

## Tasks

- **Connect to Jitsi** (`critical`, on Jibri): raised while `store.json` names no Jitsi Meet. Cleared by running Connect to Jitsi.
- **Recordings Folder** (`critical`, on Jibri): raised while no recordings volume is chosen. Cleared by running Recordings Folder.
- **Turn on Recording** (`critical`, shown on Jibri, runs Jitsi Meet's **Recording** action with Recording set on): raised while Connect to Jitsi names the Jitsi Meet on this server and its Recording is off. Cleared by saving that action with Recording on; it returns whenever Recording is turned off.

## Health Checks

One check on the `jibri` daemon, "Recorder", from Jibri's HTTP API: **success** "Ready to record" while idle and healthy, or "Recording or streaming a meeting" while busy; **starting** while Jibri connects (60-second grace). When Jibri cannot run, `main` starts no daemon and reports a single failing "Jitsi Meet" check instead, naming the cause: the chosen shared volume is no longer granted, granted read-only, or unavailable; the Jitsi Meet on this server is too old or has Recording off; or none of a remote Jitsi Meet's addresses answer.

## Backups and Restore

`main` alone: `store.json`. The `mnt` volume holds only a mount of Jitsi Meet's credentials. Recordings are on a shared volume, which StartOS backs up as its own item, never with Jibri. A restored shared volume is a new copy with a new id and no grants, so after a restore grant it to Jibri again and choose it in Recordings Folder.

## Limitations and Differences

1. **One recording or stream at a time.** Each Jibri handles one session; record two meetings at once with a second Jibri on another server.
2. **Upstream's autoscaler sidecar, statsd, Prometheus metrics, Dropbox upload and the finalize script are not configured.**
3. **A Jitsi Meet on another server must be on the same network.** Its Recorder XMPP port stays private, so a LAN or a VPN between the two servers is required.
4. **Live-stream addresses are typed by a moderator in the meeting.** Nothing fills in an Owncast address automatically.

---

## Quick Reference for AI Consumers

```yaml
package_id: jibri
image: ghcr.io/jitsi/jibri
architectures: [x86_64, aarch64]
subcontainers: [jibri]
volumes:
  main: store.json (not mounted into Jibri)
  mnt: Jitsi Meet's public/recorder/, read-only, in the JS container
  shared: the chosen shared volume → /srv/recordings
file_models:
  - store.json
startos_managed_env_vars:
  - DISPLAY
  - JIBRI_INSTANCE_ID
  - XMPP_SERVER
  - XMPP_DOMAIN
  - XMPP_AUTH_DOMAIN
  - XMPP_INTERNAL_MUC_DOMAIN
  - XMPP_MUC_DOMAIN
  - XMPP_HIDDEN_DOMAIN
  - JIBRI_BREWERY_MUC
  - JIBRI_XMPP_USER
  - JIBRI_XMPP_PASSWORD
  - JIBRI_RECORDER_USER
  - JIBRI_RECORDER_PASSWORD
  - JIBRI_RECORDING_DIR
  - PUBLIC_URL
  - XMPP_TRUST_ALL_CERTS # false
  - CHROMIUM_FLAGS
dependencies:
  - jitsi # optional; required while recording for the Jitsi Meet on this server
interfaces: none
actions:
  - connect
  - recordings-folder
tasks:
  - { action: connect, severity: critical }
  - { action: recordings-folder, severity: critical }
  - { action: jitsi/recording, severity: critical } # while recording locally and Jitsi's Recording is off
health_checks:
  - jibri # displayed "Recorder"
  - jitsi # displayed "Jitsi Meet"; only when Jibri cannot run, always failing
```
