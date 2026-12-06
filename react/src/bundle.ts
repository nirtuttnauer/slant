// The library build's entry (vite.config.ts): every export of index.ts, plus
// the stylesheet, which Vite writes out as dist/slant.css and leaves out of the
// JavaScript. index.ts itself imports no CSS, so an app that builds from the
// source, as the TUTN site does, loads only the stylesheets it imports.
import './styles/index.css'

export * from './index'
