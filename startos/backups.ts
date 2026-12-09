import { sdk } from './sdk'

// Recordings live on a shared volume, which StartOS backs up on its own.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) => sdk.Backups.ofVolumes('main'),
)
