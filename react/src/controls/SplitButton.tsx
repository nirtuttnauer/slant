import {
  forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { ChevronDownIcon } from '../icons'
import { safeId, useButtonGroup, useControllableState, useMergedRefs, useSlant } from '../internal'
import {
  Menu, MenuContext, MenuPopup, openingItem, renderItems, type MenuContextValue, type MenuItem, type MenuPlacement, type OpenFocus,
} from '../navigation/Menu'
import { Button, type ButtonProps } from '../primitives'
import type { Tone } from '../theme'
import { ButtonGroup } from './ButtonGroup'

/**
 * One entry of the split button's menu: Menu's own item type, so groups, separators, checkbox and radio items,
 * disabled items and submenus all work.
 */
export type SplitButtonItem = MenuItem

export type SplitButtonProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'onClick' | 'children'> & {
  /** The action's content, which also names it: "Open in Editor", "Merge". */
  children: ReactNode
  /** The main action, run by a click, Enter or Space on the action half. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  /**
   * The other actions as data, as Menu takes them: `{ id, label, kind?, checked?, disabled?, group?, stickyGroup?,
   * textValue?, shortcut?, keyshortcuts?, items? }` or `{ separator: true }`.
   */
  items?: SplitButtonItem[]
  /**
   * The other actions as parts, after any `items`: SplitButton.Item, SplitButton.CheckboxItem, SplitButton.RadioItem,
   * SplitButton.Group, SplitButton.Sub and SplitButton.Separator (Menu's own parts).
   */
  menu?: ReactNode
  /** Called with the chosen menu item's id. Checkbox items keep the menu open; the rest close it. */
  onSelect?: (id: string) => void
  /**
   * Emphasis, shared by both halves.
   * @default 'secondary', or the ButtonGroup's
   */
  variant?: ButtonProps['variant']
  /** Semantic colour, shared by both halves, as Button takes it. */
  tone?: Tone
  /**
   * Height on the control scale, shared by both halves.
   * @default 'md', or the ButtonGroup's
   */
  size?: 'sm' | 'md' | 'lg'
  /** Disables both halves: neither takes focus, and the menu closes. */
  disabled?: boolean
  /**
   * Disables only the action, with aria-disabled, so it keeps its tab stop and Alt+ArrowDown still opens the menu,
   * which stays usable.
   */
  actionDisabled?: boolean
  /**
   * The menu button's accessible name, which also names the menu.
   * @default messages.moreActions ("More actions")
   */
  menuLabel?: string
  /** Whether the menu is open. Pass it with onOpenChange to control it; leave it out and the menu keeps its own state. */
  open?: boolean
  /** Whether the menu starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /**
   * The side of the control the menu hangs from, and the edge it lines up with: `bottom-end` lines its end edge up with
   * the menu button's. Start and end follow the text direction, and it flips when this side lacks room.
   */
  placement?: MenuPlacement
}

// A main action and a menu of the others, drawn as one attached control: the
// action's Button and a chevron menu Button in an attached ButtonGroup. They
// are two tab stops. The menu is Menu's own list, with its keys, submenus and
// portal, hung from the whole control; Escape and choosing return focus to the
// menu button. The ref, className, style and other attributes go on the group.
export const SplitButton = Object.assign(forwardRef<HTMLDivElement, SplitButtonProps>(function SplitButton({
  children, onClick, items, menu, onSelect, variant, tone = 'accent', size, disabled = false, actionDisabled = false, menuLabel,
  open: openProp, defaultOpen = false, onOpenChange, placement = 'bottom-end', className, ...rest
}, ref) {
  const { messages } = useSlant()
  // Inside a ButtonGroup or toolbar, take its size and variant, as a Button would.
  const outer = useButtonGroup()
  const key = safeId(useId(), 'split-button')
  const listId = `${key}-list`, buttonId = `${key}-button`
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const shown = open && !disabled
  const [active, setActive] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('first')
  const select = useRef(onSelect)
  select.current = onSelect

  // Turning disabled on closes the menu, so it doesn't come back with it.
  useEffect(() => { if (disabled) setOpen(false) }, [disabled, setOpen])

  const close = useCallback((focusButton: boolean) => {
    setOpen(false)
    if (focusButton) button.current?.focus()
  }, [setOpen])
  const show = (focus: OpenFocus) => {
    if (disabled) return
    if (shown && list.current) { openingItem(list.current, focus)?.focus(); return }
    intent.current = focus
    setOpen(true)
  }
  const context = useMemo<MenuContextValue>(() => ({
    active,
    activate: setActive,
    choose: (id, kind) => {
      select.current?.(id)
      if (kind !== 'checkbox') close(true)
    },
  }), [active, close])

  // Alt+ArrowDown on the action opens the menu on its first item; ArrowDown
  // alone stays with the browser.
  const actionKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' || !event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    show('first')
  }
  // The menu button answers as Menu's trigger does.
  const menuKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    show(event.key === 'ArrowDown' ? 'checked' : 'last')
  }
  const act = (event: MouseEvent<HTMLButtonElement>) => {
    if (actionDisabled) { event.preventDefault(); return }
    onClick?.(event)
  }

  return <ButtonGroup ref={rootRef} attached size={size ?? outer?.size} variant={variant ?? outer?.variant}
    className={cx('sl-split-button', className)} {...rest}>
    <Button className="sl-split-button-action" tone={tone} disabled={disabled} aria-disabled={actionDisabled && !disabled ? true : undefined}
      onClick={act} onKeyDown={actionKeys}>
      {children}
    </Button>
    <Button ref={button} id={buttonId} className="sl-split-button-menu" tone={tone} disabled={disabled}
      aria-label={menuLabel ?? messages.moreActions} aria-haspopup="menu" aria-expanded={shown} aria-controls={shown ? listId : undefined}
      onClick={() => shown ? close(true) : show('checked')} onKeyDown={menuKeys}>
      <ChevronDownIcon size={14} />
    </Button>
    {shown && <MenuContext.Provider value={context}>
      <MenuPopup id={listId} labelledBy={buttonId} placement={placement} trigger={button} anchor={root} list={list} intent={intent} onClose={close}>
        {items && renderItems(items)}
        {menu}
      </MenuPopup>
    </MenuContext.Provider>}
  </ButtonGroup>
}), { Item: Menu.Item, CheckboxItem: Menu.CheckboxItem, RadioItem: Menu.RadioItem, Group: Menu.Group, Separator: Menu.Separator, Sub: Menu.Sub })
