import { useMemo, type MutableRefObject, type Ref, type RefCallback } from 'react'

// Writes one node into every ref given: callback refs, ref objects, or nothing.
export function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) (ref as MutableRefObject<T | null>).current = node
}

export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return node => { for (const ref of refs) setRef(ref, node) }
}

// mergeRefs, kept stable while the refs are, so React does not detach and
// reattach the node on every render.
export function useMergedRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the refs are the dependencies
  return useMemo(() => mergeRefs(...refs), refs)
}
