import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.0.11509.2:0',
  releaseNotes: {
    en_US: 'Initial release for StartOS.',
    es_ES: 'Primera versión para StartOS.',
    de_DE: 'Erstveröffentlichung für StartOS.',
    pl_PL: 'Pierwsze wydanie dla StartOS.',
    fr_FR: 'Première version pour StartOS.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
