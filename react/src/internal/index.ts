// Slant's internals: the hooks and helpers every component is built on. Not
// exported from the package (src/index.ts leaves this folder out), so they can
// change between releases; components import them from here.
export { SlantContext, useSlant, useAnnouncer, useIsomorphicLayoutEffect, speak, type SlantContextValue, type Announce, type Politeness } from './context'
export { defaultMessages, type SlantMessages } from './messages'
export { useControllableState } from './useControllableState'
export { useMergedRefs, mergeRefs, setRef } from './useMergedRefs'
export { useRovingFocus, type RovingOptions } from './useRovingFocus'
export { useDismiss, type DismissReason } from './useDismiss'
export { useAnchor, type AnchorOptions, type Placement, type Side, type Align } from './useAnchor'
export { useFocusTrap } from './useFocusTrap'
export { useScrollLock } from './useScrollLock'
export { useMotionGate, useMediaQuery, useReducedMotion, useFinePointer, type MotionGateOptions } from './useMotion'
export { Portal, PortalContainer, type PortalProps } from './Portal'
export { Slot, type SlotProps } from './Slot'
export { safeId, clamp, clampPercent, a11yLabel, isRtl, tabbables } from './utils'
export {
  FieldContext, FieldReset, useField, useFieldPart, useFieldControl, InputGroupContext, useInputGroup, ButtonGroupContext, useButtonGroup,
  type FieldContextValue, type FieldPart, type FieldControl, type FieldControlOwn, type InputGroupContextValue, type ButtonGroupContextValue,
} from './field'
export {
  Listbox, ListboxPopup, optionText, optionId, stepOption, firstOption, lastOption, useTypeahead,
  type ListOption, type ListboxProps, type ListboxPopupProps, type Typeahead,
} from './listbox'
export { useClipboard, selectText, type CopyResult } from './useClipboard'
export { useNow } from './useNow'
export { useHoverIntent, type HoverIntentOptions } from './useHoverIntent'
export { useReorder, type ReorderOptions } from './useReorder'
export {
  parseCombo, comboFromEvent, matchesCombo, sameCombo, formatCombo, formatComboText, ariaKeyShortcuts, isReservedCombo, isApple, normalizeKey,
  type KeyCombo,
} from './keys'
export {
  diffSequence, diffLines, diffWords, diffHunks, diffStats, splitLines, tokenize,
  type DiffOp, type DiffOpType, type DiffLine, type DiffLineType, type DiffHunk, type DiffStats,
} from './diff'
export { highlightCode, codeLines, renderSegments, highlightable, type CodeToken, type CodeSegment } from './highlight'
