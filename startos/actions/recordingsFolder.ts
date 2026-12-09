import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { folderPattern } from '../utils'

const { InputSpec, Value } = sdk

export const recordingsFolder = sdk.Action.withInput(
  'recordings-folder',

  {
    name: i18n('Recordings Folder'),
    description: i18n(
      'Choose the shared volume Jibri saves recordings to, and the folder in it.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },

  InputSpec.of({
    volume: Value.dynamicSelect(async ({ effects }) => {
      const grants = await sdk.getSharedVolumes(effects).once()
      const writable = grants.filter((g) => !g.readonly)
      return {
        name: i18n('Shared volume'),
        description: i18n(
          'A shared volume appears here once you grant Jibri read and write access to it.',
        ),
        values: Object.fromEntries(writable.map((g) => [g.id, g.name])),
        default: writable[0]?.id ?? '',
      }
    }),
    folder: Value.text({
      name: i18n('Folder'),
      description: i18n(
        'Created in the shared volume if it does not exist. Each recording gets a subfolder of its own.',
      ),
      required: true,
      default: 'Jitsi Recordings',
      patterns: [
        {
          regex: folderPattern,
          description: i18n('One folder name, without slashes'),
        },
      ],
    }),
  }),

  async () => {
    const store = await storeJson.read().once()
    return {
      volume: store?.recordingsVolume ?? undefined,
      folder: store?.recordingsFolder,
    }
  },

  async ({ effects, input }) => {
    const grant = (await sdk.getSharedVolumes(effects).once()).find(
      (g) => g.id === input.volume,
    )
    if (!grant || grant.readonly)
      throw new Error(
        i18n(
          'Grant Jibri read and write access to a shared volume first, then choose it here.',
        ),
      )
    await storeJson.merge(effects, {
      recordingsVolume: grant.id,
      recordingsFolder: input.folder.trim(),
    })
  },
)
