import { decodeRecorderConnection } from 'jitsi-startos/startos/utils'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value, Variants } = sdk

export const connect = sdk.Action.withInput(
  'connect',

  {
    name: i18n('Connect to Jitsi'),
    description: i18n(
      'Choose the Jitsi Meet this Jibri records for: the one on this server, or one on another server.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },

  InputSpec.of({
    jitsi: Value.union({
      name: i18n('Jitsi Meet'),
      default: 'local',
      variants: Variants.of({
        local: { name: i18n('On this server'), spec: InputSpec.of({}) },
        remote: {
          name: i18n('On another server'),
          spec: InputSpec.of({
            connection: Value.text({
              name: i18n('Connection string'),
              description: i18n(
                'From the Recorder Connection Details action of Jitsi Meet on the other server, with "Allow recorders on other servers" turned on there.',
              ),
              required: true,
              default: null,
              masked: true,
            }),
          }),
        },
      }),
    }),
  }),

  async () => {
    const store = await storeJson.read().once()
    return store?.jitsi === 'remote'
      ? {
          jitsi: {
            selection: 'remote' as const,
            value: { connection: store.connection ?? '' },
          },
        }
      : { jitsi: { selection: 'local' as const, value: {} } }
  },

  async ({ effects, input }) => {
    if (input.jitsi.selection === 'local') {
      await storeJson.merge(effects, { jitsi: 'local', connection: null })
      return
    }
    const connection = input.jitsi.value.connection.trim()
    try {
      decodeRecorderConnection(connection)
    } catch {
      throw new Error(
        i18n(
          'That is not a connection string from Jitsi Meet. Copy it again from Recorder Connection Details.',
        ),
      )
    }
    await storeJson.merge(effects, { jitsi: 'remote', connection })
  },
)
