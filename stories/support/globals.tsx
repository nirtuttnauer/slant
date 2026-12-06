import { createContext, useContext } from 'react'
import type { Decorator } from '@storybook/react-vite'
import { defaultKitTheme, isKitTheme, type KitTheme } from '../../docs/theme'

export type Scheme = 'light' | 'dark'

// The two toolbar choices every story can read: the site's colour scheme
// (<html data-theme>, as public/theme.js sets it) and the kit theme.
export type StoryGlobals = { scheme: Scheme; kitTheme: KitTheme }
const Globals = createContext<StoryGlobals>({ scheme: 'dark', kitTheme: defaultKitTheme })
export const useStoryGlobals = () => useContext(Globals)

// Applied to every story from .storybook/preview.tsx. The scheme is written
// during render, not in an effect, so the first paint already has it.
export const withGlobals: Decorator = (Story, { globals }) => {
  const scheme: Scheme = globals.scheme === 'light' ? 'light' : 'dark'
  const kitTheme: KitTheme = isKitTheme(globals.kitTheme) ? globals.kitTheme : defaultKitTheme
  document.documentElement.dataset.theme = scheme
  return <Globals.Provider value={{ scheme, kitTheme }}><Story /></Globals.Provider>
}
