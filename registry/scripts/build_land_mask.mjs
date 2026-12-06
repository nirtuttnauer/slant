// Builds Planet's land mask, react/src/media/land.ts, from Natural
// Earth's 1:110m land polygons (public domain). The mask is an equirectangular
// grid of 2° cells, 180 columns from 180° W eastward by 90 rows from the North
// Pole southward, one bit per cell (1 = land), packed most significant bit
// first and stored as base64. A cell is land when at least half of a 4 × 4 grid
// of sample points inside it falls on a land polygon. No network: download the
// GeoJSON yourself and pass its path.
//
//   curl -sLO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
//   npm run build:land -- ne_110m_land.geojson --version=5.2.0-pre           prints land.ts
//   npm run build:land -- ne_110m_land.geojson --version=5.2.0-pre --write   writes it
//
// --version is Natural Earth's version (the VERSION file beside the GeoJSON in
// its repository), recorded in the header of land.ts.
import { readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const target = resolve(root, 'react/src/media/land.ts');
const sourceUrl = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson';

const args = process.argv.slice(2);
const input = args.find(arg => !arg.startsWith('--'));
const write = args.includes('--write');
const version = args.find(arg => arg.startsWith('--version='))?.slice('--version='.length) ?? 'unknown';
if (!input) {
  console.error('Usage: npm run build:land -- <ne_110m_land.geojson> [--version=x.y.z] [--write]');
  process.exit(1);
}

const cell = 2, columns = 360 / cell, rows = 180 / cell, samples = 4;

// Every polygon as its rings ([outer, ...holes]), each ring with its bounding box.
const geojson = JSON.parse(await readFile(input, 'utf8'));
const polygons = [];
for (const feature of geojson.features ?? []) {
  const geometry = feature.geometry;
  if (!geometry) continue;
  const list = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  for (const rings of list) {
    polygons.push(rings.map(points => {
      let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
      for (const [x, y] of points) { west = Math.min(west, x); east = Math.max(east, x); south = Math.min(south, y); north = Math.max(north, y); }
      return { points, west, east, south, north };
    }));
  }
}
if (!polygons.length) { console.error(`✖ ${input} holds no polygons`); process.exit(1); }

// Even-odd ray casting against one ring.
function inRing(ring, x, y) {
  if (x < ring.west || x > ring.east || y < ring.south || y > ring.north) return false;
  let inside = false;
  const { points } = ring;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const isLand = (x, y) => polygons.some(([outer, ...holes]) => inRing(outer, x, y) && !holes.some(hole => inRing(hole, x, y)));

const bytes = new Uint8Array(Math.ceil((columns * rows) / 8));
let land = 0, landArea = 0, area = 0;
for (let row = 0; row < rows; row++) {
  const north = 90 - row * cell;
  // The cell's share of the sphere's surface, for the area-weighted fraction below.
  const weight = Math.sin((north * Math.PI) / 180) - Math.sin(((north - cell) * Math.PI) / 180);
  for (let column = 0; column < columns; column++) {
    const west = -180 + column * cell;
    let hits = 0;
    for (let sy = 0; sy < samples; sy++) {
      for (let sx = 0; sx < samples; sx++) {
        if (isLand(west + ((sx + 0.5) / samples) * cell, north - ((sy + 0.5) / samples) * cell)) hits++;
      }
    }
    area += weight;
    if (hits * 2 < samples * samples) continue;
    const index = row * columns + column;
    bytes[index >> 3] |= 0x80 >> (index & 7);
    land++;
    landArea += weight;
  }
}

const base64 = Buffer.from(bytes).toString('base64');
const lines = base64.match(/.{1,96}/g) ?? [];
const date = new Date().toISOString().slice(0, 10);
const command = ['npm run build:land --', basename(input), ...args.filter(arg => arg.startsWith('--'))].join(' ');

const source = `// Planet's land mask: where the land is, on an equirectangular grid of ${cell}°
// cells, ${columns} columns from 180° W eastward by ${rows} rows from the North Pole
// southward, one bit per cell (1 = land), packed most significant bit first,
// in base64. A cell is land when at least half of it is.
//
// Source: Natural Earth, 1:110m physical vectors, Land (ne_110m_land),
//   version ${version}, ${sourceUrl}
//   Licence: public domain (https://www.naturalearthdata.com/about/terms-of-use/).
// Generated ${date} by registry/scripts/build_land_mask.mjs:
//   ${command}
// ${land} of ${columns * rows} cells are land (${((land / (columns * rows)) * 100).toFixed(1)}%; ${((landArea / area) * 100).toFixed(1)}% of the surface by area).
// Don't edit it by hand: rerun the command above.

/** Degrees per cell. */
export const landCell = ${cell}
/** Cells per row, from 180° W eastward. */
export const landColumns = ${columns}
/** Rows, from the North Pole southward. */
export const landRows = ${rows}

const mask = [
${lines.map(line => `  '${line}',`).join('\n')}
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

/** Whether the point at \`lat\`, \`lon\` (degrees north and east) is land. */
export function isLand(lat: number, lon: number) {
  const row = Math.min(landRows - 1, Math.max(0, Math.floor((90 - lat) / landCell)))
  const column = ((Math.floor((lon + 180) / landCell) % landColumns) + landColumns) % landColumns
  return landCells()[row * landColumns + column] === 1
}
`;

console.error(`${land} of ${columns * rows} cells are land (${((land / (columns * rows)) * 100).toFixed(1)}%; ${((landArea / area) * 100).toFixed(1)}% by area); ${bytes.length} bytes, ${base64.length} characters of base64.`);
if (write) {
  await writeFile(target, source);
  console.error(`Wrote ${target}`);
} else process.stdout.write(source);
