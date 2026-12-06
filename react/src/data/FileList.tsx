import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { Progress } from '../controls'
import { XIcon } from '../icons'
import { clampPercent, useSlant } from '../internal'
import { Button } from '../primitives'

export type FileListProps = HTMLAttributes<HTMLUListElement>

// A list of FileItems.
export const FileList = forwardRef<HTMLUListElement, FileListProps>(function FileList({ className, ...rest }, ref) {
  return <ul ref={ref} className={cx('sl-files', className)} {...rest} />
})

export type FileItemProps = Omit<HTMLAttributes<HTMLLIElement>, 'children'> & {
  /** The file name. It also names the progress bar ("<name> upload"). */
  name: string
  /** A short type tag shown in the box, e.g. "CSV". */
  type: string
  /** A formatted size for the status line, e.g. "2.4 MB". */
  size?: string
  /** How far the upload is, 0 to 100. Values outside that range are clamped. */
  progress: number
  /**
   * Colours the bar and picks the status text.
   * @default done at 100, else uploading
   */
  status?: 'uploading' | 'done' | 'failed'
  /** Shows a Retry button on a failed upload. */
  onRetry?: () => void
  /**
   * The Retry button's text.
   * @default messages.retry
   */
  retryLabel?: string
  /**
   * Replaces the status text.
   * @default messages.uploaded, messages.uploadFailed, or messages.percent(progress)
   */
  statusText?: ReactNode
  /** Shows a remove button, a ghost ×, at the end of the head row, which calls this. Move focus somewhere that stays when the item goes. */
  onRemove?: () => void
  /**
   * The remove button's accessible name.
   * @default messages.removeFile(name) ("Remove <name>")
   */
  removeLabel?: string
}

// A file uploading in place: type box, name, status line and progress bar,
// with Retry on a failed upload and a remove button when asked for.
export const FileItem = forwardRef<HTMLLIElement, FileItemProps>(function FileItem(
  { name, type, size, progress, status, onRetry, retryLabel, statusText, onRemove, removeLabel, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const percent = clampPercent(progress)
  const state = status ?? (percent >= 100 ? 'done' : 'uploading')
  const text = statusText ?? (state === 'failed' ? messages.uploadFailed : state === 'done' ? messages.uploaded : messages.percent(Math.floor(percent)))
  return <li ref={ref} className={cx('sl-file', className)} data-status={state} {...rest}>
    <span className="sl-file-type" aria-hidden="true">{type}</span>
    <div className="sl-file-body">
      <div className="sl-file-head">
        <strong className="sl-file-name" title={name}>{name}</strong>
        {state === 'failed' && onRetry && <Button variant="ghost" tone="danger" size="sm" onClick={onRetry}>{retryLabel ?? messages.retry}</Button>}
        {onRemove && <Button className="sl-file-remove" variant="ghost" size="sm" icon aria-label={removeLabel ?? messages.removeFile(name)} onClick={onRemove}>
          <XIcon size={14} />
        </Button>}
      </div>
      <span className="sl-file-meta">{size !== undefined && <>{size} · </>}<span className="sl-file-status" aria-live="polite">{text}</span></span>
      <Progress value={percent} label={messages.upload(name)} tone={state === 'failed' ? 'danger' : state === 'done' ? 'success' : 'accent'} />
    </div>
  </li>
})
