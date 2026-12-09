import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'jibri',
  title: 'Jibri',
  license: 'Apache-2.0',
  packageRepo: 'https://github.com/Start9Labs/jibri-startos',
  upstreamRepo: 'https://github.com/jitsi/jibri',
  marketingUrl: 'https://jitsi.org',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'mnt'],
  sharedVolumes: true,
  // Chrome and ffmpeg take about 2 GB per recording.
  hardwareRequirements: { ram: 4 * 1024 ** 3 },
  images: {
    jibri: {
      source: { dockerTag: 'ghcr.io/jitsi/jibri:stable-11509-2' },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
