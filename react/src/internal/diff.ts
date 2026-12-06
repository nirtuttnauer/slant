// Differences between two texts, for DiffView and anything else that shows a
// change: a Myers diff over any sequence, lines numbered on both sides, the
// changed words inside a changed line, and unified hunks with context. Plain
// functions with no imports, so shared/slant-internals.test.mjs can run them.

export type DiffOpType = 'equal' | 'insert' | 'delete'
export type DiffOp<T> = { type: DiffOpType; items: T[] }

export type DiffLineType = 'context' | 'add' | 'remove'
export type DiffLine = {
  type: DiffLineType
  text: string
  /** The line's number in the old text; absent on added lines. */
  oldNumber?: number
  /** The line's number in the new text; absent on removed lines. */
  newNumber?: number
  /** The changed parts of a changed line, as [start, end) character offsets into `text`. Absent when the whole line changed. */
  marks?: [number, number][]
}
export type DiffHunk = { oldStart: number; oldLines: number; newStart: number; newLines: number; lines: DiffLine[] }
export type DiffStats = { added: number; removed: number }

function append<T>(ops: DiffOp<T>[], type: DiffOpType, items: T[]) {
  if (!items.length) return
  const last = ops[ops.length - 1]
  if (last?.type === type) last.items.push(...items)
  else ops.push({ type, items: [...items] })
}

// The shortest edit between a[a0..a1) and b[b0..b1), by Myers' O(ND)
// algorithm. Past `limit` edits it gives up and reports the range as
// replaced, so a huge unrelated pair costs bounded time and memory.
function myers<T>(a: readonly T[], b: readonly T[], a0: number, a1: number, b0: number, b1: number, equal: (x: T, y: T) => boolean, limit: number): DiffOp<T>[] {
  const n = a1 - a0, m = b1 - b0
  if (!n && !m) return []
  if (!n) return [{ type: 'insert', items: b.slice(b0, b1) }]
  if (!m) return [{ type: 'delete', items: a.slice(a0, a1) }]
  const max = n + m, offset = max + 1
  const v = new Int32Array(2 * max + 3)
  // trace[d] is v as it stood before step d, kept for k from -(d+1) to d+1.
  const trace: Int32Array[] = []
  let found = -1
  const cap = Math.min(max, limit)
  search: for (let d = 0; d <= cap; d++) {
    trace.push(v.slice(offset - d - 1, offset + d + 2))
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1
      let y = x - k
      while (x < n && y < m && equal(a[a0 + x], b[b0 + y])) { x++; y++ }
      v[offset + k] = x
      if (x >= n && y >= m) { found = d; break search }
    }
  }
  if (found < 0) return [{ type: 'delete', items: a.slice(a0, a1) }, { type: 'insert', items: b.slice(b0, b1) }]

  // Walk back from the end, one edit per step, collecting single moves in reverse.
  const reversed: [DiffOpType, T][] = []
  let x = n, y = m
  for (let d = found; d >= 0; d--) {
    const band = trace[d]
    const at = (k: number) => band[k + d + 1]
    const k = x - y
    const previousK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1
    const previousX = at(previousK), previousY = previousX - previousK
    while (x > previousX && y > previousY) { reversed.push(['equal', a[a0 + x - 1]]); x--; y-- }
    if (d > 0) {
      if (x === previousX) reversed.push(['insert', b[b0 + previousY]])
      else reversed.push(['delete', a[a0 + previousX]])
    }
    x = previousX; y = previousY
  }
  const ops: DiffOp<T>[] = []
  for (let index = reversed.length - 1; index >= 0; index--) append(ops, reversed[index][0], [reversed[index][1]])
  return ops
}

// The edit from `a` to `b` as runs of equal, deleted and inserted items, with
// deletions before insertions where both replace the same place. A common
// prefix and suffix are matched first, which makes most real diffs cheap.
export function diffSequence<T>(a: readonly T[], b: readonly T[], equal: (x: T, y: T) => boolean = Object.is, limit = 2000): DiffOp<T>[] {
  let start = 0
  while (start < a.length && start < b.length && equal(a[start], b[start])) start++
  let endA = a.length, endB = b.length
  while (endA > start && endB > start && equal(a[endA - 1], b[endB - 1])) { endA--; endB-- }
  const ops: DiffOp<T>[] = []
  append(ops, 'equal', a.slice(0, start))
  for (const op of myers(a, b, start, endA, start, endB, equal, limit)) append(ops, op.type, op.items)
  append(ops, 'equal', a.slice(endA))
  // Put each deletion before the insertion it sits beside, then merge runs
  // the swaps brought together.
  for (let moved = true; moved;) {
    moved = false
    for (let index = 0; index < ops.length - 1; index++) {
      if (ops[index].type === 'insert' && ops[index + 1].type === 'delete') {
        [ops[index], ops[index + 1]] = [ops[index + 1], ops[index]]
        moved = true
      }
    }
  }
  const merged: DiffOp<T>[] = []
  for (const op of ops) append(merged, op.type, op.items)
  return merged
}

// A text's lines, without a final empty line for a trailing newline, and with
// any carriage return before the newline dropped.
export function splitLines(text: string) {
  if (!text) return []
  const lines = text.split('\n').map(line => line.endsWith('\r') ? line.slice(0, -1) : line)
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

// Words, runs of whitespace, and single symbols, in any script.
export function tokenize(text: string) {
  return text.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? []
}

// The word-level change between two lines: runs of equal, deleted and
// inserted text, deletions first.
export function diffWords(before: string, after: string): { type: DiffOpType; text: string }[] {
  return diffSequence(tokenize(before), tokenize(after)).map(op => ({ type: op.type, text: op.items.join('') }))
}

// Character ranges of the removed and added words, or null when the lines
// share too little for marks to help (the whole line reads as changed).
function wordMarks(before: string, after: string): { removed: [number, number][]; added: [number, number][] } | null {
  const removed: [number, number][] = [], added: [number, number][] = []
  let oldAt = 0, newAt = 0, shared = 0
  for (const part of diffWords(before, after)) {
    const length = part.text.length
    if (part.type === 'equal') { oldAt += length; newAt += length; if (part.text.trim()) shared += length }
    else if (part.type === 'delete') { removed.push([oldAt, oldAt + length]); oldAt += length }
    else { added.push([newAt, newAt + length]); newAt += length }
  }
  const longest = Math.max(before.trim().length, after.trim().length)
  if (!longest || shared / longest < 0.3) return null
  return { removed, added }
}

// Every line of both texts in order, each numbered on the side it belongs to.
// A changed line (a removed line followed by an added one at the same place)
// gets `marks` on the words that changed, when the two share enough to make
// them worth showing.
export function diffLines(before: string, after: string): DiffLine[] {
  const ops = diffSequence(splitLines(before), splitLines(after))
  const lines: DiffLine[] = []
  let oldNumber = 1, newNumber = 1
  for (let index = 0; index < ops.length; index++) {
    const op = ops[index]
    if (op.type === 'equal') {
      for (const text of op.items) lines.push({ type: 'context', text, oldNumber: oldNumber++, newNumber: newNumber++ })
      continue
    }
    if (op.type === 'delete' && ops[index + 1]?.type === 'insert') {
      const removed = op.items, inserted = ops[index + 1].items
      const pairs = Math.min(removed.length, inserted.length)
      const marks = removed.map((text, line) => line < pairs ? wordMarks(text, inserted[line]) : null)
      removed.forEach((text, line) => lines.push({ type: 'remove', text, oldNumber: oldNumber++, ...(marks[line] ? { marks: marks[line].removed } : {}) }))
      inserted.forEach((text, line) => lines.push({ type: 'add', text, newNumber: newNumber++, ...(line < pairs && marks[line] ? { marks: marks[line].added } : {}) }))
      index++
      continue
    }
    for (const text of op.items) {
      if (op.type === 'delete') lines.push({ type: 'remove', text, oldNumber: oldNumber++ })
      else lines.push({ type: 'add', text, newNumber: newNumber++ })
    }
  }
  return lines
}

// How many lines were added and removed.
export function diffStats(lines: readonly DiffLine[]): DiffStats {
  let added = 0, removed = 0
  for (const line of lines) {
    if (line.type === 'add') added++
    else if (line.type === 'remove') removed++
  }
  return { added, removed }
}

// The changes grouped into unified hunks, each with up to `context` unchanged
// lines around it; changes closer than twice that share a hunk. Start numbers
// follow the unified format: a side with no lines starts at the line before.
export function diffHunks(lines: readonly DiffLine[], context = 3): DiffHunk[] {
  const changed = lines.map((line, index) => line.type === 'context' ? -1 : index).filter(index => index >= 0)
  if (!changed.length) return []
  const ranges: [number, number][] = []
  for (const index of changed) {
    const from = Math.max(0, index - context), to = Math.min(lines.length - 1, index + context)
    const last = ranges[ranges.length - 1]
    if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to)
    else ranges.push([from, to])
  }
  return ranges.map(([from, to]) => {
    const slice = lines.slice(from, to + 1)
    const oldLines = slice.filter(line => line.type !== 'add').length
    const newLines = slice.filter(line => line.type !== 'remove').length
    // The first number on each side within the hunk, else the one before it.
    const firstOld = slice.find(line => line.oldNumber !== undefined)?.oldNumber
    const firstNew = slice.find(line => line.newNumber !== undefined)?.newNumber
    const before = (key: 'oldNumber' | 'newNumber') => {
      for (let index = from - 1; index >= 0; index--) { const value = lines[index][key]; if (value !== undefined) return value }
      return 0
    }
    return {
      oldStart: oldLines ? firstOld ?? 0 : before('oldNumber'),
      oldLines,
      newStart: newLines ? firstNew ?? 0 : before('newNumber'),
      newLines,
      lines: slice,
    }
  })
}
