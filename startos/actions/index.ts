import { sdk } from '../sdk'
import { connect } from './connect'
import { recordingsFolder } from './recordingsFolder'

export const actions = sdk.Actions.of()
  .addAction(connect)
  .addAction(recordingsFolder)
