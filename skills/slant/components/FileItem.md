# FileItem

A file uploading in place: type box, name, status line and progress bar, with Retry on a failed upload and a remove button when asked for.

```tsx
import { FileItem } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [File item](https://tutn.io/lab/slant/docs/file-item)
- Source: [react/src/data/FileList.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/FileList.tsx)

## Usage

```tsx
import { FileItem, FileList, Slant } from '@tutn/slant'

// Each item is an li: put it in a FileList.
<FileList>
  {/* Without a status, progress decides: done at 100, uploading below. */}
  <FileItem name="eval-results.csv" type="CSV" size="2.4 MB" progress={38} />
  <FileItem name="agent-handoff.md" type="MD" size="12 KB" progress={100} />

  {/* Failed turns the bar danger; onRetry adds the Retry button. */}
  <FileItem name="model-weights.safetensors" type="BIN" size="1.8 GB" progress={61}
    status="failed" onRetry={retry} retryLabel="Try again" />

  {/* onRemove adds a remove button (named "Remove notes.md") at the end of the head row. */}
  <FileItem name="notes.md" type="MD" progress={100} onRemove={() => remove('notes.md')} />

  {/* Your own status line. */}
  <FileItem name="notes.md" type="MD" progress={0} statusText="Waiting for Wi-Fi" />
</FileList>

// Or rename the built-in strings for every item under a root.
<Slant messages={{ uploaded: 'Sent', uploadFailed: 'Not sent', retry: 'Try again', upload: name => `Sending ${name}`, removeFile: name => `Discard ${name}` }}>…</Slant>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `FileItem`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | **required** | The file name. It also names the progress bar ("<name> upload"). |
| `type` | `string` | **required** | A short type tag shown in the box, e.g. "CSV". |
| `size` | `string` | — | A formatted size for the status line, e.g. "2.4 MB". |
| `progress` | `number` | **required** | How far the upload is, 0 to 100. Values outside that range are clamped. |
| `status` | `'uploading' \| 'done' \| 'failed'` | `done at 100, else uploading` | Colours the bar and picks the status text. |
| `onRetry` | `() => void` | — | Shows a Retry button on a failed upload. |
| `retryLabel` | `string` | `messages.retry` | The Retry button's text. |
| `statusText` | `ReactNode` | `messages.uploaded, messages.uploadFailed, or messages.percent(progress)` | Replaces the status text. |
| `onRemove` | `() => void` | — | Shows a remove button, a ghost ×, at the end of the head row, which calls this. Move focus somewhere that stays when the item goes. |
| `removeLabel` | `string` | `messages.removeFile(name) ("Remove <name>")` | The remove button's accessible name. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLLIElement>, 'children'>` | — | className, style, other attributes and the ref go on the li. It takes no children. |

## Notes

Progress outside 0–100 is clamped, in the status text and on the bar, and the percent is rounded down: 99.6 reads 99%. `failed` only comes from you; without `status`, an item is done at 100 and uploading below. The default strings (`uploaded`, `uploadFailed`, `percent`, `upload`, `retry` and `removeFile`) come from the nearest `<Slant messages>`; `retryLabel`, `removeLabel` and `statusText` override them for one item.

## Related

- [FileList](FileList.md): A list of FileItems.
- [Slant](Slant.md): The themed root.

## Styles

Classes: `sl-file`, `sl-file-body`, `sl-file-head`, `sl-file-meta`, `sl-file-name`, `sl-file-remove`, `sl-file-type`.

Tokens its styles read: `--sl-bg`, `--sl-danger`, `--sl-duration-base`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
