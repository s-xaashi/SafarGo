import { sampleAccounts } from './mock/data'
import { createMockApi } from './mock/mockApi'
import type { Api } from './types'

/**
 * The single place the interface gets its data from. No backend exists yet, so
 * this is the in-browser sample. When it does, write an `Api` implementation
 * that calls it and swap it in here; nothing else should need to change.
 */
export const api: Api = createMockApi()
export const usingSampleData = true
export { sampleAccounts }

export * from './types'
