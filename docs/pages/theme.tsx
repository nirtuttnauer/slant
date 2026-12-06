import '../styles/theme-builder.css'
import ThemeBuilder from '../theme-builder/ThemeBuilder'
import type { DocPage } from '../types'

// Theme builder: make a theme in the browser, watch real components and the
// build's contrast gate follow it, and export it as CSS, a kit-tokens.json
// entry and SwiftUI. The builder lives in src/lab/docs/theme-builder.
const page: DocPage = {
  Demo: ThemeBuilder,
  usage: `/* forest.css is the CSS export, loaded after Slant's stylesheet.
   Slant's rules sit in @layer slant, so it wins without extra specificity. */
import '@tutn/slant/styles.css'
import './forest.css'
import { Slant } from '@tutn/slant'

// The theme prop is typed to the built-in ids, so set the attribute itself.
// Every --sl-* token inside follows, and nested roots without a theme inherit it.
<Slant data-theme="forest">
  <App />
</Slant>

// Without React, on the hosted slant.css, the attribute is the whole contract.
<div class="slant" data-theme="forest">…</div>`,
  usageFile: 'App.tsx',
  notes: <>
    <p>The builder runs the build's own code, <code>shared/kit-tokens.lib.mjs</code>, in the browser. The contrast gate is the one <code>npm run build:tokens</code> runs before it writes anything: the same pairs and the same minimums, from the <code>contrast</code> map in <code>shared/kit-tokens.json</code>. A theme that fails here would stop the build too. The preview is a nested Slant root whose inline style is the exported CSS block, so the tinted <code>-soft</code> backgrounds are mixed from your colours exactly as they will be in your app.</p>
    <p>After any edit the address bar holds the theme, so the link shares it.</p>
    <h3>Making a theme built-in</h3>
    <p>To ship a theme with Slant itself, paste the <code>kit-tokens.json</code> export into <code>themes</code> in <code>shared/kit-tokens.json</code>, add its id to the <code>ThemeId</code> type in <code>slant/react/src/theme.ts</code> (the build doesn't write the type) and to the theme list <code>scripts/kit-tokens.test.mjs</code> expects, then run <code>npm run build:tokens</code>. The gate runs first; then the theme lands in <code>tokens.css</code>, in the package's <code>themes</code> list, and so in every theme switcher, in <code>TUTNTheme.swift</code>, and in the hosted <code>slant.css</code> and <code>tokens.json</code>. <code>npm run test:slant</code> runs the story tests once per theme in the JSON, so the new theme is covered with no other change.</p>
    <h3>Overlays</h3>
    <p>Menus, toasts and tooltips render in a host at the end of the page that copies the root's <code>theme</code> prop, not an attribute set by hand. To carry a theme of your own into them too, pass it as the prop with a cast, <code>{`theme={'forest' as ThemeId}`}</code>, which sets the same attribute.</p>
    <p>See <a href="/lab/slant/docs/theming">Theming</a> for roots, nesting, direction and density, and <a href="/lab/slant/docs/tokens">Tokens</a> for every variable and its value in each built-in theme.</p>
  </>,
}

export default page
