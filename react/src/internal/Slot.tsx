import { Children, cloneElement, forwardRef, isValidElement, version, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'
import { useMergedRefs } from './useMergedRefs'

type AnyProps = Record<string, unknown>

// The slot's props under the child's: class names join, styles merge (the
// child's win), and when both pass the same handler, the child's runs first
// and the slot's runs unless the child prevented the default.
function mergeProps(slot: AnyProps, child: AnyProps): AnyProps {
  const merged: AnyProps = { ...slot, ...child }
  for (const key of Object.keys(slot)) {
    const ours = slot[key], theirs = child[key]
    if (/^on[A-Z]/.test(key) && typeof ours === 'function' && typeof theirs === 'function') {
      merged[key] = (event: { defaultPrevented?: boolean }, ...rest: unknown[]) => {
        theirs(event, ...rest)
        if (!event?.defaultPrevented) ours(event, ...rest)
      }
    }
  }
  merged.className = cx(slot.className as string, child.className as string) || undefined
  if (slot.style || child.style) merged.style = { ...(slot.style as object), ...(child.style as object) }
  return merged
}

// React 19 moved an element's ref onto its props.
const refOf = (element: ReactElement): Ref<unknown> | undefined =>
  Number(version.split('.')[0]) >= 19 ? (element.props as { ref?: Ref<unknown> }).ref : (element as unknown as { ref?: Ref<unknown> }).ref

export type SlotProps = HTMLAttributes<HTMLElement> & { children?: ReactNode }

// `asChild`: instead of rendering its own element, a component renders its
// single child with its own props, class and ref merged in, so a Button can
// be a link or a router's Link and keep its look and behaviour. The merged ref
// stays the same callback while both refs do, so a re-render never detaches
// the child's node: a parent reading the ref mid-commit (focus handed back as
// a layer unmounts) still finds it.
export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot({ children, ...props }, ref) {
  const child = Children.only(children)
  const merged = useMergedRefs(ref, isValidElement(child) ? refOf(child) : undefined)
  if (!isValidElement(child)) return null
  return cloneElement(child, { ...mergeProps(props, child.props as AnyProps), ref: merged } as AnyProps)
})
