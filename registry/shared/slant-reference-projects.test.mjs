import test from 'node:test';
import assert from 'node:assert/strict';
import { kitPieces } from './kit.mjs';
import { slantComponent } from './slant-components.mjs';
import { projectsReference, projectsReferenceSource } from './slant-reference-projects.mjs';
import { referenceStatuses, shippedPhases } from './slant-reference.mjs';

const pieceIds = new Set(kitPieces.map(piece => piece.id));
const exists = name => Boolean(slantComponent(name));
const projects = Object.keys(projectsReferenceSource.projects);

test('every gap is listed once, with its sources', () => {
  const names = projectsReference.map(entry => entry.name);
  assert.equal(new Set(names).size, names.length, 'Gap names are unique');
  for (const entry of projectsReference) {
    assert.ok(entry.sources.length, `${entry.name}: names at least one source`);
    for (const source of entry.sources) {
      const [project, path] = source.split(/:(.*)/s);
      assert.ok(projects.includes(project), `${entry.name}: "${project}" is a known project`);
      assert.ok(path && !path.startsWith('/'), `${entry.name}: "${source}" is a path from the project's root`);
    }
  }
});

test('every gap is classified, and each status carries what it needs', () => {
  for (const entry of projectsReference) {
    const label = `${entry.name} (${entry.status})`;
    assert.ok(referenceStatuses.includes(entry.status), `${label}: known status`);
    const phased = () => assert.ok(Number.isInteger(entry.phase) && entry.phase >= 9 && entry.phase <= 13, `${label}: a phase from 9 to 13`);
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

test('what the projects list says Slant has, Slant has', () => {
  for (const entry of projectsReference.filter(item => item.status === 'have' || item.status === 'extend')) {
    for (const name of entry.slant) assert.ok(exists(name), `${entry.name}: ${name} is not in shared/slant-components.mjs`);
  }
});

// A planned component that now exists means the matrix fell behind the code.
test('nothing planned for the projects list has already shipped', () => {
  for (const entry of projectsReference.filter(item => item.status === 'add')) {
    assert.ok(!entry.slant.every(exists), `${entry.name}: ${entry.slant.join(', ')} shipped; mark it "have" (or "extend")`);
  }
});

// Anything still open in a phase listed in `shippedPhases` means the matrix
// fell behind: close it (mark it "have") or move it to a later phase.
test('nothing on the projects list is still open in a phase that has shipped', () => {
  for (const entry of projectsReference) {
    const open = entry.status === 'extend' || entry.status === 'add' || (entry.status === 'recipe' && !pieceIds.has(entry.piece));
    assert.ok(!(open && shippedPhases.includes(entry.phase)), `${entry.name}: phase ${entry.phase} has shipped; mark it "have" or move it to a later phase`);
  }
});
