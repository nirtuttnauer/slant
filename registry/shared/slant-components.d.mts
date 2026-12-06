export type SlantComponentGroup = 'primitives' | 'controls' | 'forms' | 'overlays' | 'navigation' | 'layout' | 'data' | 'charts' | 'feedback' | 'people' | 'chat' | 'media' | 'loaders'
export type SlantComponentEntry = {
  name: string
  exports: readonly string[]
  group: SlantComponentGroup
  docs: string
  since: string
  status: 'stable' | 'beta' | 'deprecated'
}
export const slantComponentGroups: readonly SlantComponentGroup[]
export const slantComponents: readonly SlantComponentEntry[]
export function slantComponent(name: string): SlantComponentEntry | undefined
