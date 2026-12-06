import test from 'node:test';
import assert from 'node:assert/strict';
import { kitCategories, kitCategory, kitPagePath, kitPieces, kitVersion, labGalleries, swiftFile } from './kit.mjs';
import { slantDocs } from './slant-docs.mjs';

// Versions compare by number, not as strings: '0.2.0' comes before '0.10.0'.
const notAfter = (a, b) => {
  const [x, y] = [a, b].map(version => version.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i];
  return true;
};

test('every kit entry has a unique descriptive slug, copy, notes, and a known category', () => {
  const slugs = kitPieces.map(piece => piece.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(!slugs.includes('kit') && !slugs.includes('slant'), 'the Slant docs own /lab/kit and /lab/slant');
  for (const gallery of labGalleries) assert.ok(!slugs.includes(gallery.slug.replace(/^lab\//, '')), `the ${gallery.id} gallery owns /${gallery.slug}`);
  for (const piece of kitPieces) {
    assert.match(piece.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, piece.slug);
    assert.ok(piece.description.length >= 40 && piece.description.length <= 220, `${piece.slug}: description length ${piece.description.length}`);
    assert.ok(piece.usage.length >= 1 && piece.a11y.length >= 1, `${piece.slug}: usage and accessibility notes`);
    assert.ok(kitCategory(piece), `${piece.slug}: category`);
    assert.match(piece.swiftName, /^[A-Z][A-Za-z]+$/);
    assert.ok(notAfter(piece.since, kitVersion), `${piece.slug}: since ${piece.since} is not after ${kitVersion}`);
    assert.equal(kitPagePath(piece), `/lab/${piece.slug}`);
    assert.match(swiftFile(piece), /^swift\/TUTNKit\/Sources\/TUTNKit\/[A-Za-z]+\/[A-Za-z]+\.swift$/);
  }
  assert.deepEqual(kitCategories.map(category => category.id), ['controls', 'data', 'components', 'workspace', 'loaders']);
});

// Retired slugs 308 to the piece that replaced them, so none may be a live
// slug, a gallery, or the docs' /lab/kit and /lab/slant.
test('piece aliases are retired slugs that nothing else owns', () => {
  const slugs = new Set(kitPieces.map(piece => piece.slug));
  const aliases = kitPieces.flatMap(piece => piece.aliases ?? []);
  assert.equal(new Set(aliases).size, aliases.length, 'Each alias belongs to one piece');
  for (const alias of aliases) {
    assert.match(alias, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, alias);
    assert.ok(!slugs.has(alias), `${alias} is a live piece slug`);
    assert.ok(!['kit', 'slant', ...labGalleries.map(gallery => gallery.slug.replace(/^lab\//, ''))].includes(alias), `${alias} is taken`);
  }
  // The nine loaders, each a piece until 0.4, are one Loader piece now.
  assert.deepEqual(kitPieces.find(piece => piece.id === 'loader')?.aliases,
    ['pixel-cube', 'wave-grid', 'pixel-orbit', 'helix', 'stack-flip', 'pixel-ring', 'stack-drop', 'scan-grid', 'squash-bounce']);
  assert.deepEqual(labGalleries.map(gallery => gallery.id), ['components'], 'The loaders have no gallery of their own');
});

// A piece page links to the docs of the component it is built from.
test('every kit entry names a Slant docs page that exists', () => {
  const docs = new Set(slantDocs.map(entry => entry.slug));
  for (const piece of kitPieces) assert.ok(docs.has(piece.docs), `${piece.slug}: docs page "${piece.docs}" is not in shared/slant-docs.mjs`);
});
