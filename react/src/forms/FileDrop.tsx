import { forwardRef, useEffect, useId, useRef, useState, type DragEvent as ReactDragEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { UploadIcon } from '../icons'
import { Portal, safeId, useAnnouncer, useField, useFieldControl, useMergedRefs, useSlant } from '../internal'

/** A file FileDrop turned away, and why: not in `accept`, over `maxSize`, or past `maxFiles`. */
export type FileRejection = { file: File; reason: 'type' | 'size' | 'count' }

export type FileDropProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'size' | 'children'> & {
  /** Called with the files a drop or a pick brings in that pass `accept`, `maxSize` and `maxFiles`; not called when none do. */
  onFiles?: (files: File[]) => void
  /** Called with the files a drop or a pick turned away, each with its reason; not called when there are none. */
  onReject?: (rejections: FileRejection[]) => void
  /** The largest file accepted, in bytes. */
  maxSize?: number
  /**
   * The most files one drop or pick may bring in; the ones past it are
   * rejected with the reason `count`.
   * @default 1 without `multiple`, else no limit
   */
  maxFiles?: number
  /** A line under the prompt, such as the types and size allowed. It describes the input. */
  hint?: ReactNode
  /** Replaces the prompt (“Choose files or drop them here”); it also names the input. */
  children?: ReactNode
  /**
   * `md` is a roomy zone with the icon over the prompt; `sm` is one compact row.
   * @default 'md'
   */
  size?: 'sm' | 'md'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /**
   * Where files can be dropped. `zone` is the zone alone. `window` is the whole page too: while files
   * are dragged anywhere over it, an overlay across the window shows where to drop them (with the
   * prompt, or children, and the hint), and a drop anywhere is taken as a drop on the zone. Disabled,
   * it leaves drags over the page alone.
   * @default 'zone'
   */
  scope?: 'zone' | 'window'
}

// Whether a file matches an `accept` list: extensions (".png"), exact MIME
// types ("image/png") and wildcards ("image/*"), as the file picker reads it.
function accepts(file: File, accept: string | undefined) {
  const tokens = (accept ?? '').split(',').map(token => token.trim().toLowerCase()).filter(Boolean)
  if (!tokens.length) return true
  const fileName = file.name.toLowerCase(), type = file.type.toLowerCase()
  return tokens.some(token => token.startsWith('.') ? fileName.endsWith(token)
    : token.endsWith('/*') ? type.startsWith(token.slice(0, -1))
    : type === token)
}

// An IDREF list of the ids given, or undefined when there are none.
const idList = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

// Puts files into a file input, so its form submits them. Browsers without the
// DataTransfer constructor keep what the input had.
function fill(input: HTMLInputElement | null, files: File[]) {
  if (!input || typeof DataTransfer === 'undefined') return
  try {
    const transfer = new DataTransfer()
    for (const file of files) transfer.items.add(file)
    input.files = transfer.files
  } catch { /* An older engine: the input keeps its files. */ }
}

// Whether a drag carries files, rather than text or a link.
const carriesFiles = (transfer: DataTransfer | null | undefined) => Boolean(transfer?.types.includes('Files'))

// A drop zone over a native file input: click it, or focus it and press Enter
// or Space, to pick files; drag files onto it to drop them. Both paths filter
// by `accept`, `maxSize` and `maxFiles`, report through onFiles and onReject,
// and announce the outcome. It keeps no list: show the files yourself, in a
// FileList. With scope="window" the whole page takes drops too, behind an
// overlay that shows while files are dragged over it. The ref and every other
// attribute reach the <input type="file">; className and style go on the zone.
export const FileDrop = forwardRef<HTMLInputElement, FileDropProps>(function FileDrop({
  onFiles, onReject, maxSize, maxFiles, hint, children, size = 'md', invalid, scope = 'zone', accept, multiple, disabled, name,
  className, style, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const base = safeId('sl-file-drop', useId())
  const promptId = `${base}-prompt`, hintId = `${base}-hint`
  const input = useRef<HTMLInputElement>(null)
  const inputRef = useMergedRefs(ref, input)
  const zone = useRef<HTMLLabelElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  // dragenter and dragleave fire for every child the pointer crosses; the zone
  // is dragged over while more have been entered than left.
  const depth = useRef(0)
  // scope="window": whether files are being dragged over the page.
  const [overWindow, setOverWindow] = useState(false)

  const hasHint = hint !== undefined && hint !== null && hint !== false
  const field = useFieldControl({ ...rest, invalid, disabled, 'aria-describedby': idList(hasHint && hintId, rest['aria-describedby']) })
  // The prompt names the input (the hint only describes it), after the
  // field's label inside a Field; the caller's own name wins.
  const fieldLabel = useField()
  const ownName = rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : idList(fieldLabel?.hasLabel && fieldLabel.labelId, promptId))
  const watching = scope === 'window' && !field.disabled
  // Over the window, the zone shows the page's drag, which the overlay hides from the zone itself.
  const active = watching ? overWindow : dragging

  // Sorts a drop or a pick, reports it, and announces it. Returns the accepted files.
  const take = (list: FileList | null) => {
    const files = Array.from(list ?? [])
    if (!files.length) return []
    const limit = maxFiles ?? (multiple ? Number.POSITIVE_INFINITY : 1)
    const accepted: File[] = [], rejected: FileRejection[] = []
    for (const file of files) {
      if (!accepts(file, accept)) rejected.push({ file, reason: 'type' })
      else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: 'size' })
      else if (accepted.length >= limit) rejected.push({ file, reason: 'count' })
      else accepted.push(file)
    }
    if (accepted.length) onFiles?.(accepted)
    if (rejected.length) onReject?.(rejected)
    announce([accepted.length && messages.filesAdded(accepted.length), rejected.length && messages.filesRejected(rejected.length)].filter(Boolean).join('. '))
    return accepted
  }
  // The page's listeners outlive a render; they take through the latest one.
  const latestTake = useRef(take)
  latestTake.current = take

  // scope="window": the document's drags. A drag that carries files shows the
  // overlay and may drop anywhere; a drop off the zone goes through take() as
  // the zone's own would, and one on the zone is left to the zone.
  useEffect(() => {
    const page = zone.current?.ownerDocument
    if (!watching || !page) return
    let entered = 0
    const reset = () => { entered = 0; setOverWindow(false) }
    const enter = (event: DragEvent) => {
      if (!carriesFiles(event.dataTransfer)) return
      entered += 1
      setOverWindow(true)
    }
    const leave = (event: DragEvent) => {
      if (!entered) return
      // The overlay covers the window and lets the pointer through its
      // contents, so a drag that leaves it has left the window (or was called
      // off), whatever the count says: an element removed from under the
      // pointer never sends its dragleave.
      entered = event.target === overlay.current ? 0 : entered - 1
      if (!entered) setOverWindow(false)
    }
    // Claimed, so the browser lets the files drop here rather than open them.
    const over = (event: DragEvent) => {
      if (!carriesFiles(event.dataTransfer)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const drop = (event: DragEvent) => {
      reset()
      if (!carriesFiles(event.dataTransfer)) return
      event.preventDefault()
      if (zone.current?.contains(event.target as Node | null)) return
      fill(input.current, latestTake.current(event.dataTransfer?.files ?? null))
    }
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') reset() }
    page.addEventListener('dragenter', enter)
    page.addEventListener('dragleave', leave)
    page.addEventListener('dragover', over)
    page.addEventListener('drop', drop)
    page.addEventListener('dragend', reset)
    page.addEventListener('keydown', keydown)
    return () => {
      page.removeEventListener('dragenter', enter)
      page.removeEventListener('dragleave', leave)
      page.removeEventListener('dragover', over)
      page.removeEventListener('drop', drop)
      page.removeEventListener('dragend', reset)
      page.removeEventListener('keydown', keydown)
      setOverWindow(false)
    }
  }, [watching])

  // A disabled zone still claims the drag, so a file dropped on it is not
  // opened by the browser, but it shows no drop effect and takes nothing.
  const claim = (event: ReactDragEvent<HTMLLabelElement>) => {
    if (!carriesFiles(event.dataTransfer)) return false
    event.preventDefault()
    if (field.disabled) { event.dataTransfer.dropEffect = 'none'; return false }
    event.dataTransfer.dropEffect = 'copy'
    return true
  }

  return <>
    <label ref={zone} className={cx('sl-file-drop', className)} style={style} data-size={size}
      data-dragging={active ? '' : undefined} data-disabled={field.disabled ? '' : undefined} data-invalid={field.invalid ? '' : undefined}
      onDragEnter={event => { if (claim(event)) { depth.current += 1; setDragging(true) } }}
      onDragOver={claim}
      onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false) }}
      onDrop={event => {
        const claimed = claim(event)
        depth.current = 0
        setDragging(false)
        if (claimed) fill(input.current, take(event.dataTransfer.files))
      }}>
      <input aria-labelledby={ownName} {...rest} ref={inputRef} className="sl-file-drop-input" type="file" accept={accept} multiple={multiple} name={name}
        id={field.id} disabled={field.disabled} required={field.required} aria-invalid={field.invalid || undefined} aria-describedby={field.describedBy}
        onChange={event => {
          const picked = event.currentTarget
          const accepted = take(picked.files)
          // Without a name nothing submits the files, so the input is emptied
          // and the same file can be picked again; with one, it keeps only the
          // files that were let in.
          if (name === undefined) picked.value = ''
          else if (accepted.length !== (picked.files?.length ?? 0)) fill(picked, accepted)
        }} />
      <UploadIcon className="sl-file-drop-icon" size={size === 'sm' ? 16 : 22} />
      <span className="sl-file-drop-body">
        <span className="sl-file-drop-prompt" id={promptId}>
          {active ? messages.dropHere : children ?? <><span className="sl-file-drop-button">{messages.chooseFiles}</span> {messages.dropFiles}</>}
        </span>
        {hasHint && <span className="sl-file-drop-hint" id={hintId}>{hint}</span>}
      </span>
    </label>
    {/* Pointer-only, so hidden from assistive technology: the zone and its picker are the keyboard's way in. */}
    {watching && overWindow && <Portal className="sl-file-drop-layer">
      <div ref={overlay} className="sl-file-drop-overlay" aria-hidden="true">
        <div className="sl-file-drop-overlay-frame">
          <div className="sl-file-drop-overlay-body">
            <UploadIcon className="sl-file-drop-overlay-icon" size={28} />
            <span className="sl-file-drop-overlay-prompt">{children ?? messages.dropHere}</span>
            {hasHint && <span className="sl-file-drop-overlay-hint">{hint}</span>}
          </div>
        </div>
      </div>
    </Portal>}
  </>
})
