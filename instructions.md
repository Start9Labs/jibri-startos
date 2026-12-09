# Jibri

## Documentation

- [Jibri](https://github.com/jitsi/jibri) — upstream overview of how Jibri records and streams.
- [Jitsi Meet handbook: Docker Jibri](https://jitsi.github.io/handbook/docs/devops-guide/devops-guide-docker) — upstream setup reference for the Jibri image.

## Getting set up

Jibri asks for two things before it starts.

1. Grant Jibri a shared volume with read and write access, then run **Recordings Folder** and choose it. Recordings are saved in a folder there, **Jitsi Recordings** unless you name another.
2. Run **Connect to Jitsi**:
   - **On this server:** Jibri then asks you to turn on **Recording** in Jitsi Meet. Do that, and it connects by itself.
   - **On another server:** in Jitsi Meet on that server, run **Recording** and turn on **Allow recorders on other servers**, then run **Recorder Connection Details** there and paste its **Connection string** here. Both servers must be on the same network, such as your LAN or a VPN.

The **Recorder** health check turns green once Jibri is connected and ready.

## Using Jibri

A moderator starts and stops a recording from the meeting's menu in Jitsi Meet. Each recording is saved in its own subfolder of the recordings folder, as an MP4 you can open from anything else you have shared that volume with, such as a file browser.

With **Live streaming** turned on in Jitsi Meet's Recording action, the meeting's menu also offers a live stream. Enter a YouTube stream key, or a full RTMP address with its key, for example your Owncast's stream ingest address followed by `/` and a stream key.

### Actions

- **Connect to Jitsi** — choose the Jitsi Meet this Jibri records for. Run it again with new connection details whenever the other server's change.
- **Recordings Folder** — choose where new recordings go.

Jibri records or streams one meeting at a time, and each recording needs about 2 GB of memory and two processor cores while it runs.
