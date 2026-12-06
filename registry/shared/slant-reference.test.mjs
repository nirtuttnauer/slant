import test from 'node:test';
import assert from 'node:assert/strict';
import { kitPieces } from './kit.mjs';
import { slantComponent } from './slant-components.mjs';
import { referenceGroups, referenceSource, referenceStatuses, shippedPhases, slantReference } from './slant-reference.mjs';

// Module counts per group, as the reference index lists them; a guard against
// a dropped or doubled row when the list is edited.
const groupSizes = {
  'Actions': 12, 'Forms and input': 27, 'Overlays': 7, 'Navigation': 9, 'Layout and structure': 20,
  'Data': 8, 'Charts': 21, 'Feedback and status': 10, 'Media and motion': 15, 'AI components': 12,
};
const pieceIds = new Set(kitPieces.map(piece => piece.id));
const exists = name => Boolean(slantComponent(name));

test('every reference module is listed once, in its group, in the index order', () => {
  assert.equal(slantReference.length, referenceSource.total);
  const names = slantReference.map(entry => entry.name);
  assert.equal(new Set(names).size, names.length, 'Module names are unique');
  assert.deepEqual(Object.keys(groupSizes), [...referenceGroups]);
  for (const [group, size] of Object.entries(groupSizes)) {
    assert.equal(slantReference.filter(entry => entry.group === group).length, size, `${group} has ${size} modules`);
  }
  const order = slantReference.map(entry => referenceGroups.indexOf(entry.group));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'Entries follow the group order');
});

test('every module is classified, and each status carries what it needs', () => {
  for (const entry of slantReference) {
    const label = `${entry.group} › ${entry.name} (${entry.status})`;
    assert.ok(referenceStatuses.includes(entry.status), `${label}: known status`);
    const phased = () => assert.ok(Number.isInteger(entry.phase) && entry.phase >= 1 && entry.phase <= 13, `${label}: a phase from 1 to 13`);
    switch (entry.status) {
      case 'have':
        assert.ok(entry.slant.length, `${label}: names the Slant component`);
        break;
      case 'extend':
        assert.ok(entry.slant.length && entry.note, `${label}: names the component and what it lacks`);
        phased();
        break;
      case 'add':
        assert.ok(entry.slant.length, `${label}: names the planned component`);
        phased();
        break;
      case 'recipe':
        assert.match(entry.piece ?? '', /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: a kit piece id`);
        if (!pieceIds.has(entry.piece)) phased();
        break;
      default:
        assert.ok(entry.reason && entry.reason.length >= 20, `${label}: says why`);
        assert.equal(entry.slant.length, 0, `${label}: names no component`);
    }
  }
});

test('what the reference says Slant has, Slant has', () => {
  for (const entry of slantReference.filter(item => item.status === 'have' || item.status === 'extend')) {
    for (const name of entry.slant) assert.ok(exists(name), `${entry.name}: ${name} is not in shared/slant-components.mjs`);
  }
});

// A planned component that now exists means the matrix fell behind the code.
test('nothing planned has already shipped', () => {
  for (const entry of slantReference.filter(item => item.status === 'add')) {
    assert.ok(!entry.slant.every(exists), `${entry.name}: ${entry.slant.join(', ')} shipped; mark it "have" (or "extend")`);
  }
});

// Anything still open in a phase listed in `shippedPhases` means the matrix
// fell behind: close it (mark it "have") or move it to a later phase.
test('nothing is still open in a phase that has shipped', () => {
  for (const entry of slantReference) {
    const open = entry.status === 'extend' || entry.status === 'add' || (entry.status === 'recipe' && !pieceIds.has(entry.piece));
    assert.ok(!(open && shippedPhases.includes(entry.phase)), `${entry.name}: phase ${entry.phase} has shipped; mark it "have" or move it to a later phase`);
  }
});
