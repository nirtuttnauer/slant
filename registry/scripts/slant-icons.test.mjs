import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

// The React pack exports `FooIcon`; TUTNKit's SlantIcon has `case foo`.
const react = [...read('react/src/icons.tsx').matchAll(/^export const (\w+)Icon = icon\('(\w+)'/gm)];
const swift = [...read('swift/TUTNKit/Sources/TUTNKit/Icons/SlantIcon.swift').matchAll(/^ {4}case (\w+) = "([^"]+)"$/gm)];

test('every Slant icon is named after itself and exported once', () => {
  assert.ok(react.length >= 60, `${react.length} icons`);
  for (const [, name, displayName] of react) assert.equal(displayName, `${name}Icon`);
  const names = react.map(([, name]) => name);
  assert.equal(new Set(names).size, names.length);
});

test('SlantIcon in TUTNKit has a case for every React icon, in the same order', () => {
  const lowerFirst = name => name[0].toLowerCase() + name.slice(1);
  assert.deepEqual(swift.map(([, name]) => name), react.map(([, name]) => lowerFirst(name)));
});
