// Planet's land mask: where the land is, on an equirectangular grid of 2°
// cells, 180 columns from 180° W eastward by 90 rows from the North Pole
// southward, one bit per cell (1 = land), packed most significant bit first,
// in base64. A cell is land when at least half of it is.
//
// Source: Natural Earth, 1:110m physical vectors, Land (ne_110m_land),
//   version 5.2.0-pre, https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
//   Licence: public domain (https://www.naturalearthdata.com/about/terms-of-use/).
// Generated 2026-10-30 by scripts/build_land_mask.mjs:
//   node scripts/build_land_mask.mjs ne_110m_land.geojson --version=5.2.0-pre --write
// 5432 of 16200 cells are land (33.5%; 29.1% of the surface by area).
// Don't edit it by hand: rerun the command above.

/** Degrees per cell. */
export const landCell = 2
/** Cells per row, from 180° W eastward. */
export const landColumns = 180
/** Rows, from the North Pole southward. */
export const landRows = 90

const mask = [
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAf8Af+AAAAAAAAAAAAAAAAAAAAAAAAf/////+AAAAAAAABgAAAAAAAAAAAAAf8f///wAA8AAAAAB8AAAAAAAAAAAgAj4f//',
  '/wAAAAAAEAAGAAAAAAAAAAAOivwAf//wAAAAADAAP/wAHAAAAAAAD8m3wAP//gAAAAAMBD///8DAAAABQAAfw3/gH//gAAA4',
  'AEDf//////gAAf////xZjwD/+AAAH/AA7/////////8P//////h+H/gAAAf/z//f////////Mf/////9H4D8AeAA+/P/////',
  '//////AP/////wA4B4AAAD5////////////+Af/////gHgA4AAAP5///////////PwAHgP///gH0AAAAAH4//////////CIA',
  'AAAB///4D+AAAAGCx/////////4A4AAAAA////H/gAAAKCD/////////wA4AAAAAP///n/wAAAbP///////////AwAAAAAP/',
  '////wAAADf//////////9AAAAAAAH////4YAAAB///////////9AAAAAAAD////8AAAAB///////////4AAAAAAAD////+AA',
  'AAB//5fP//////wAAAAAAAD////gAAAAPxnwPP//////DAAAAAAAD////AAAAAfiT//n/////+CAAAAAAAD///+AAAAAfADf',
  '/n////+MCAAAAAAAB///8AAAAAOGAP/3/////mMAAAAAAAA///8AAAAAH+AA///////E8AAAAAAAAf//wAAAAAP/AA//////',
  '/BAAAAAAAAAP//gAAAAAf/7////////gAAAAAAAAAD/AwAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAA',
  'AAAAAC+AAAAAAD///+/0X///+AAAAAAAAAAAeAQAAAAD////f/D///8gAAAAAAAAAAeEEAAAAD////v+B/z/AAAAAAAAAAAA',
  'PMBgAAAD////v+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAA',
  'AD////+AAcAfgAAAAAAAAAAAABBwAAAD////9gAMATAAAAAAAAAAAAAAj/AAAB/////gAIAQAIAAAAAAAAAAAAH/gAAA////',
  '/gACAIAIAAAAAAAAAAAAH/8AAAeH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAc',
  'eAAAAAAAAAAAAAP//gAAAD//4AAAAMeggAAAAAAAAAAAP//8AAAB//wAAAAGcg+AAAAAAAAAAAf///AAAA//wAAAACAAPgAA',
  'AAAAAAAAP///gAAA//wAAAABQAHwAAAAAAAAAAH///AAAA//wAAAAAAAAYAAAAAAAAAAH///AAAAf/wAAAAAAAAAAAAAAAAA',
  'AAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgAAAAAAAAAAA//+AAAA//jgAAAAAf7gAAAAAAAAAAAf/8',
  'AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4AAAAAAAAAAAf/4AAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+',
  'CAAAAAH//8AAAAAAAAAAA//AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAA',
  'D//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AAAAAAAAAAB/gAAAAAAAAAAAAAAAD4AE',
  'AAAAAAAAB/AAAAAAAAAAAAAAAAAAAGAAAAAAAAB8AAAAAAAAAAAAAAAAAQAIAAAAAAAAB8AAAAAAAAAAAAAAAAAQAYAAAAAA',
  'AAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAeAAef+//gAAAAAAAAAAAMAAAAAAABP/+H//////AA',
  'AAAAAAAAB+AAAAAf////8////////AAAAAAAGGA/AAAB///////////////gAAAf/////8AAAH//////////////+AAAn///',
  '//+AAAH///////////////8AAE//////4ABw////////////////8AAAX//////gDA////////////////wAAAf/////////',
  '/////////////////A/83///////////////////////////////////////////////////////////////////////////',
  '////////////',
].join('')

let cells: Uint8Array | undefined

/** The mask unpacked: one byte per cell (1 = land), row by row from the north, decoded once. */
export function landCells(): Uint8Array {
  if (cells) return cells
  const packed = atob(mask)
  const unpacked = new Uint8Array(landColumns * landRows)
  for (let index = 0; index < unpacked.length; index++) unpacked[index] = (packed.charCodeAt(index >> 3) >> (7 - (index & 7))) & 1
  cells = unpacked
  return cells
}

/** Whether the point at `lat`, `lon` (degrees north and east) is land. */
export function isLand(lat: number, lon: number) {
  const row = Math.min(landRows - 1, Math.max(0, Math.floor((90 - lat) / landCell)))
  const column = ((Math.floor((lon + 180) / landCell) % landColumns) + landColumns) % landColumns
  return landCells()[row * landColumns + column] === 1
}
