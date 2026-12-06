// Unit tests for Slant's plain-logic internals: the diff and the keyboard
// shortcut helpers. Both files have no imports, so Node runs the TypeScript
// as is (type stripping); the components that use them are tested in
// Storybook (npm run test:slant).
import test from 'node:test';
import assert from 'node:assert/strict';
import { diffHunks, diffLines, diffSequence, diffStats, diffWords, splitLines } from '../../react/src/internal/diff.ts';
import {
  ariaKeyShortcuts, comboFromEvent, formatCombo, formatComboText, isReservedCombo, matchesCombo, parseCombo, sameCombo,
} from '../../react/src/internal/keys.ts';

// Rebuilds both sides from the ops, which any correct diff must allow.
const sides = ops => ({
  before: ops.filter(op => op.type !== 'insert').flatMap(op => op.items),
  after: ops.filter(op => op.type !== 'delete').flatMap(op => op.items),
});

test('diffSequence: equal, empty and one-sided inputs', () => {
  assert.deepEqual(diffSequence([], []), []);
  assert.deepEqual(diffSequence(['a', 'b'], ['a', 'b']), [{ type: 'equal', items: ['a', 'b'] }]);
  assert.deepEqual(diffSequence([], ['a']), [{ type: 'insert', items: ['a'] }]);
  assert.deepEqual(diffSequence(['a'], []), [{ type: 'delete', items: ['a'] }]);
});

test('diffSequence: the shortest edit, deletions before insertions', () => {
  const ops = diffSequence([...'ABCABBA'], [...'CBABAC']);
  assert.deepEqual(sides(ops), { before: [...'ABCABBA'], after: [...'CBABAC'] });
  const edits = ops.filter(op => op.type !== 'equal').reduce((sum, op) => sum + op.items.length, 0);
  assert.equal(edits, 5, 'Myers finds the 5-edit script for the classic example');
  const replaced = diffSequence(['a', 'x', 'c'], ['a', 'y', 'c']);
  assert.deepEqual(replaced.map(op => op.type), ['equal', 'delete', 'insert', 'equal']);
});

test('diffSequence: random pairs always rebuild both sides', () => {
  let seed = 7;
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let run = 0; run < 300; run++) {
    const make = () => Array.from({ length: Math.floor(random() * 12) }, () => 'abcd'[Math.floor(random() * 4)]);
    const a = make(), b = make();
    const ops = diffSequence(a, b);
    assert.deepEqual(sides(ops), { before: a, after: b }, `${a.join('')} → ${b.join('')}`);
    for (let index = 1; index < ops.length; index++) assert.notEqual(ops[index].type, ops[index - 1].type, 'runs are merged');
  }
});

test('diffSequence: past the limit the range reads as replaced', () => {
  const a = Array.from({ length: 50 }, (_, index) => `a${index}`), b = Array.from({ length: 50 }, (_, index) => `b${index}`);
  assert.deepEqual(diffSequence(a, b, Object.is, 10).map(op => op.type), ['delete', 'insert']);
});

test('splitLines: trailing newline and CRLF', () => {
  assert.deepEqual(splitLines(''), []);
  assert.deepEqual(splitLines('a\nb\n'), ['a', 'b']);
  assert.deepEqual(splitLines('a\r\nb'), ['a', 'b']);
  assert.deepEqual(splitLines('a\n\n'), ['a', '']);
});

test('diffLines: numbers on both sides, and word marks on a changed line', () => {
  const lines = diffLines('const a = 1\nconst b = 2\nkeep\n', 'const a = 1\nconst b = 3\nkeep\nnew line\n');
  assert.deepEqual(lines.map(line => [line.type, line.oldNumber, line.newNumber]), [
    ['context', 1, 1], ['remove', 2, undefined], ['add', undefined, 2], ['context', 3, 3], ['add', undefined, 4],
  ]);
  const [removed, added] = [lines[1], lines[2]];
  assert.deepEqual(removed.marks?.map(([from, to]) => removed.text.slice(from, to)), ['2']);
  assert.deepEqual(added.marks?.map(([from, to]) => added.text.slice(from, to)), ['3']);
  assert.equal(lines[4].marks, undefined, 'a line with no partner has no marks');
  assert.deepEqual(diffStats(lines), { added: 2, removed: 1 });
});

test('diffLines: unrelated lines get no marks', () => {
  const lines = diffLines('alpha beta gamma\n', 'one two three\n');
  assert.ok(lines.every(line => line.marks === undefined));
});

test('diffWords: changed words in any script', () => {
  assert.deepEqual(diffWords('שלום עולם', 'שלום חבר'), [
    { type: 'equal', text: 'שלום ' }, { type: 'delete', text: 'עולם' }, { type: 'insert', text: 'חבר' },
  ]);
});

test('diffHunks: context, merging and unified start numbers', () => {
  const before = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join('\n');
  const after = before.replace('line 3', 'LINE 3').replace('line 5', 'LINE 5').replace('line 18', 'LINE 18');
  const hunks = diffHunks(diffLines(before, after), 2);
  assert.equal(hunks.length, 2, 'changes 2 lines apart share a hunk; the far one gets its own');
  assert.deepEqual(hunks.map(({ oldStart, oldLines, newStart, newLines }) => [oldStart, oldLines, newStart, newLines]), [[1, 7, 1, 7], [16, 5, 16, 5]]);
  assert.deepEqual(diffHunks(diffLines('a\n', 'a\n')), []);
  const added = diffHunks(diffLines('', 'x\n'));
  assert.deepEqual([added[0].oldStart, added[0].oldLines, added[0].newStart, added[0].newLines], [0, 0, 1, 1]);
});

test('parseCombo: modifiers, named keys and the plus key', () => {
  assert.deepEqual(parseCombo('Mod+Shift+k'), { key: 'K', mod: true, ctrl: false, alt: false, shift: true, meta: false });
  assert.equal(parseCombo('alt+up').key, 'ArrowUp');
  assert.equal(parseCombo('Esc').key, 'Escape');
  assert.equal(parseCombo('Shift++').key, '+');
  assert.equal(parseCombo('+').key, '+');
  assert.equal(parseCombo('Hyper+K'), null);
  assert.equal(parseCombo(''), null);
  assert.equal(formatComboText(parseCombo('shift+mod+k')), 'Mod+Shift+K');
});

test('comboFromEvent and matchesCombo: Mod is ⌘ on a Mac and Ctrl elsewhere', () => {
  const press = (key, mods = {}) => ({ key, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods });
  assert.equal(comboFromEvent(press('Shift', { shiftKey: true }), true), null, 'a modifier alone is no shortcut');
  assert.ok(matchesCombo(press('k', { metaKey: true }), 'Mod+K', true));
  assert.ok(!matchesCombo(press('k', { ctrlKey: true }), 'Mod+K', true));
  assert.ok(matchesCombo(press('k', { ctrlKey: true }), 'Mod+K', false));
  assert.ok(matchesCombo(press('?', { shiftKey: true }), '?', false), 'Shift that only types a symbol is ignored');
  assert.ok(!matchesCombo(press('K', { shiftKey: true }), 'K', false), 'Shift on a letter counts');
  assert.ok(sameCombo(parseCombo('Mod+K'), parseCombo('Meta+K'), true));
  assert.ok(sameCombo(parseCombo('Mod+K'), parseCombo('Ctrl+K'), false));
});

test('comboFromEvent: a letter key a modifier made type something else reads as itself', () => {
  const press = (key, code, mods = {}) => ({ key, code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods });
  assert.equal(comboFromEvent(press('˚', 'KeyK', { altKey: true }), true).key, 'K', '⌥K types ˚ on a Mac');
  assert.equal(comboFromEvent(press('Dead', 'KeyE', { altKey: true }), true).key, 'E', '⌥E starts an accent on a Mac');
  assert.equal(comboFromEvent(press('¡', 'Digit1', { altKey: true }), true).key, '1');
  assert.equal(comboFromEvent(press('ל', 'KeyK', { ctrlKey: true }), false).key, 'K', 'a Hebrew layout under Ctrl');
  assert.ok(matchesCombo(press('˚', 'KeyK', { altKey: true }), 'Alt+K', true));
  assert.equal(comboFromEvent(press('ą', 'KeyA', { ctrlKey: true, altKey: true }), false).key, 'Ą', 'AltGr keeps the character it types');
  assert.equal(comboFromEvent(press('ö', 'Semicolon', { ctrlKey: true }), false).key, 'Ö', 'a key with no letter of its own keeps its character');
  assert.equal(comboFromEvent(press('q', 'KeyA', { metaKey: true }), true).key, 'Q', 'a Latin layout is read as printed');
  assert.equal(comboFromEvent(press('Dead', 'KeyE'), true), null, 'a dead key alone is no shortcut');
  assert.equal(comboFromEvent(press('Alt', 'AltLeft', { altKey: true }), true), null);
});

test('formatCombo and ariaKeyShortcuts: key caps in each platform\'s order', () => {
  const combo = parseCombo('Mod+Alt+Shift+ArrowUp');
  assert.deepEqual(formatCombo(combo, true), ['⌥', '⇧', '⌘', '↑']);
  assert.deepEqual(formatCombo(combo, false), ['Ctrl', 'Alt', 'Shift', '↑']);
  assert.equal(ariaKeyShortcuts(parseCombo('Mod+K'), true), 'Meta+K');
  assert.equal(ariaKeyShortcuts(parseCombo('Mod+K'), false), 'Control+K');
});

test('isReservedCombo: the browser keeps tab and window shortcuts', () => {
  assert.ok(isReservedCombo(parseCombo('Mod+W'), true));
  assert.ok(isReservedCombo(parseCombo('Ctrl+T'), false));
  assert.ok(isReservedCombo(parseCombo('Tab'), false));
  assert.ok(!isReservedCombo(parseCombo('Mod+K'), true));
  assert.ok(isReservedCombo(parseCombo('Shift+Tab'), false), 'Shift+Tab moves focus');
});
