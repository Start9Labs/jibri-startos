import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { newInstanceId } from '../utils'

export const seedStore = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  await storeJson.merge(effects, {
    ...(!store?.instanceId && { instanceId: newInstanceId() }),
  })
})
