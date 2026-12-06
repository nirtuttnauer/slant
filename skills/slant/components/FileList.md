# FileList

A list of FileItems.

```tsx
import { FileList } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [File list](https://tutn.io/lab/slant/docs/file-list)
- Source: [react/src/data/FileList.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/FileList.tsx)

## Usage

```tsx
import { FileItem, FileList } from '@tutn/slant'

<FileList aria-label="Attachments">
  <FileItem name="agent-handoff.md" type="MD" size="12 KB" progress={100} />
  <FileItem name="eval-results.csv" type="CSV" size="2.4 MB" progress={38} />
  <FileItem name="model-weights.safetensors" type="BIN" size="1.8 GB" progress={61} status="failed" onRetry={retry} />
</FileList>

// From your upload state: key each item by something stabler than its name.
<FileList aria-label="Attachments">
  {uploads.map(upload => <FileItem key={upload.id} name={upload.name} type={upload.type}
    size={upload.size} progress={upload.progress} status={upload.status} onRetry={() => retry(upload.id)} />)}
</FileList>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `FileList`

No props of its own: it takes the attributes of the element it renders.

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLUListElement>` | — | children (the FileItems), className, style, other attributes and the ref go on the ul. |

## Notes

FileList holds no state and has no props of its own: it lays out its FileItems with a small gap. Adding, ordering and removing files is up to you. Each item's props are on the File item page.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves to the Retry button |
| Enter / Space | retries the failed upload |

## Accessibility

- Each row's status (a percentage, uploaded or failed) is announced through a polite live region.

## Related

- [FileItem](FileItem.md): A file uploading in place: type box, name, status line and progress bar, with Retry on a failed upload and a remove button when asked for.

## Lab recipes

- [Attachments](https://tutn.io/lab/attachments): Files with type and size, uploading in place, with a retry for the one that failed. SwiftUI twin: `AttachmentList`.

## Styles

Classes: `sl-files`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
