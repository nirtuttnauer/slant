import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'
import { Slant } from '@tutn/slant'
import { docPages } from '../../docs'
import { isKitTheme } from '../../docs/theme'
import { useStoryGlobals } from './globals'

// Set by vitest.config.ts from SLANT_THEME; undefined in Storybook itself.
declare const __SLANT_STORY_THEME__: string | undefined
const forcedTheme = typeof __SLANT_STORY_THEME__ === 'string' && isKitTheme(__SLANT_STORY_THEME__) ? __SLANT_STORY_THEME__ : undefined

// Every Slant component story sits in <Slant> on the theme's own background, in
// the kit theme chosen in the toolbar, or the one a test run forces.
const withSlant: Decorator = Story => {
  const { kitTheme } = useStoryGlobals()
  return <Slant theme={forcedTheme ?? kitTheme} style={{ background: 'var(--sl-bg)', padding: 24, borderRadius: 12 }}><Story /></Slant>
}

// Spread into a Slant story file's meta: any axe violation fails its stories.
// The meta also writes `tags: ['slant']` itself (Storybook reads tags from the
// literal, not through a spread); the tag puts the file in `npm run test:slant`.
export const slantStory = {
  decorators: [withSlant],
  parameters: { a11y: { test: 'error' } },
} satisfies Pick<Meta, 'decorators' | 'parameters'>

// The live demo from a component's docs page (src/lab/docs/pages/<slug>.tsx),
// so the docs and the tests exercise the same usage.
export function docsDemo(slug: string): StoryObj {
  const page = docPages[slug]
  const Demo = page?.Demo ?? page?.piece?.Component
  if (!Demo) throw new Error(`The Slant docs page "${slug}" has no demo.`)
  return { name: 'Docs demo', render: () => <Demo /> }
}
