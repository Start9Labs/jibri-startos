import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  // Which Jitsi this Jibri records for: the one on this server, or one on
  // another server named by the connection string its Recorder Connection
  // Details action shows. Unset until Connect to Jitsi runs.
  jitsi: z.enum(['local', 'remote']).nullable().catch(null),
  connection: z.string().nullable().catch(null),
  // The shared volume recordings go to, by its stable id, and the folder in
  // it. Unset until Recordings Folder runs.
  recordingsVolume: z.string().nullable().catch(null),
  recordingsFolder: z.string().catch('Jitsi Recordings'),
  // Jibri's name in Jitsi's brewery, which must differ between recorders.
  instanceId: z.string().catch(''),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: './store.json' },
  shape,
)
