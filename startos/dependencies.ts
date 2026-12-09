import { recording } from 'jitsi-startos/startos/actions/recording'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'

const jitsi = sdk.Dependency.optional('jitsi', {
  description: i18n('The Jitsi Meet whose meetings this Jibri records'),
  metadata: {
    title: 'Jitsi Meet',
    icon: 'https://raw.githubusercontent.com/Start9Labs/jitsi-startos/master/icon.png',
  },
  versionRange: '>=2.0.11509.2:1',
  kind: 'running',
  healthChecks: ['prosody'],
  enabled: async ({ effects }) =>
    (await storeJson.read((s) => s.jitsi).const(effects)) === 'local',
}).withInit(async (effects) => {
  await sdk.action.createTask(effects, 'jitsi', recording, 'critical', {
    input: {
      kind: 'partial',
      accept: [{ ENABLE_RECORDING: true }],
      set: { ENABLE_RECORDING: true },
    },
    reason: i18n('Turn on Recording so Jibri can record meetings.'),
    when: { condition: 'input-not-matches', once: false },
  })
})

export const dependencies = sdk.Dependencies.of().addDependency(jitsi)
