import { sdk } from './sdk'

// Jibri only dials out.
export const setInterfaces = sdk.setupInterfaces(async () => [])
