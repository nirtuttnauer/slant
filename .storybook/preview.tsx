import '@fontsource-variable/inter'
import '@tutn/slant/styles.css'
import '../docs/registry'
import './preview.css'
import type { Preview } from '@storybook/react-vite'
import { kitThemes } from '../docs/theme'
import { withGlobals } from '../stories/support/globals'
import { parkPointer } from '../stories/support/input'

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withGlobals],
  beforeEach: parkPointer,
  initialGlobals: { kitTheme: 'sage' },
  globalTypes: {
    kitTheme: {
      description: 'The Slant theme used by components and recipes',
      toolbar: { title: 'Kit theme', icon: 'paintbrush', dynamicTitle: true, items: kitThemes.map(item => ({ value: item.id, title: item.name })) },
    },
  },
  parameters: {
    layout: 'padded',
    backgrounds: { disabled: true },
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i }, sort: 'requiredFirst' },
    options: { storySort: { order: ['Introduction', 'Foundations', 'TUTN Kit', 'Slant'] } },
  },
}

export default preview
