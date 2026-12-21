import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.0.11653:0',
  releaseNotes: {
    en_US:
      'Updated Jibri to the Jitsi stable-11653 release. Recordings no longer log an error when they stop. Full notes: https://github.com/jitsi/docker-jitsi-meet/releases/tag/stable-11653',
    es_ES:
      'Jibri actualizado a la versión estable stable-11653 de Jitsi. Las grabaciones ya no registran un error al detenerse. Notas completas: https://github.com/jitsi/docker-jitsi-meet/releases/tag/stable-11653',
    de_DE:
      'Jibri auf die Jitsi-Version stable-11653 aktualisiert. Aufnahmen protokollieren beim Beenden keinen Fehler mehr. Vollständige Hinweise: https://github.com/jitsi/docker-jitsi-meet/releases/tag/stable-11653',
    pl_PL:
      'Zaktualizowano Jibri do wydania Jitsi stable-11653. Nagrania nie zapisują już błędu w dzienniku po zatrzymaniu. Pełne informacje: https://github.com/jitsi/docker-jitsi-meet/releases/tag/stable-11653',
    fr_FR:
      'Jibri mis à jour vers la version stable-11653 de Jitsi. Les enregistrements ne consignent plus d’erreur à leur arrêt. Notes complètes : https://github.com/jitsi/docker-jitsi-meet/releases/tag/stable-11653',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
