import { connect } from '../actions/connect'
import { recordingsFolder } from '../actions/recordingsFolder'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const watchConnection = sdk.setupOnInit(async (effects) => {
  const store = await storeJson
    .read((s) => ({ jitsi: s.jitsi, volume: s.recordingsVolume }))
    .const(effects)
  if (!store?.jitsi)
    await sdk.action.createOwnTask(effects, connect, 'critical', {
      reason: i18n('Choose the Jitsi Meet this Jibri records for.'),
    })
  if (!store?.volume)
    await sdk.action.createOwnTask(effects, recordingsFolder, 'critical', {
      reason: i18n(
        'Grant Jibri a shared volume, then choose where it saves recordings.',
      ),
    })
})
