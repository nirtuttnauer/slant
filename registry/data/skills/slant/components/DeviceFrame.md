# DeviceFrame

The shell is decoration; the content stays live, focusable and readable.

```tsx
import { DeviceFrame } from '@tutn/slant'
```

- Group: media. Since 0.14.0, stable.
- Docs: [Device frame](https://tutn.io/lab/slant/docs/device-frame)
- Source: [react/src/media/DeviceFrame.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/DeviceFrame.tsx)

## Usage

```tsx
import { Button, DeviceFrame, Gradient, Message, Soundwave, Thread } from '@tutn/slant'

// A compact phone around real content. The frame adds no interaction.
<DeviceFrame title="Voice notes" role="group" aria-label="Phone preview">
  <div style={{ padding: 20 }}>
    <Thread label="Conversation">
      <Message author="assistant">What would you like to remember?</Message>
    </Thread>
    <Soundwave levels={[0.2, 0.6, 0.9, 0.4, 0.2]} variant="capsules" />
    <Button onClick={saveNote}>Save note</Button>
  </div>
</DeviceFrame>

// The browser fills its container. Its dots are decoration, not controls.
<DeviceFrame variant="browser" title="Project preview">
  <Project />
</DeviceFrame>

// Compose a still backdrop as a sibling, keeping the content accessible.
<div className="preview-stage">
  <Gradient variant="ribbon" running={false} className="preview-backdrop" />
  <DeviceFrame className="preview-phone"><App /></DeviceFrame>
</div>

.preview-stage { position: relative; isolation: isolate; padding: 32px 12px; }
.preview-backdrop { position: absolute; inset: 0; height: 100%; z-index: -1; }
.preview-phone { margin-inline: auto; --sl-device-frame-height: 30rem; }
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DeviceFrame`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'phone' \| 'browser'` | `'phone'` | A compact phone shell or a full-width browser window. |
| `title` | `string` | — | A visible title in the decorative chrome. Name meaningful regions with aria-label and role. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the outer frame. Children render inside the scrolling viewport. |

## Notes

### Live content

DeviceFrame supplies a shell for a product preview. Put real components, an image or other content inside; buttons and links keep their normal behaviour. The frame's speaker and browser dots are decorative and take no focus. A frame does not simulate an operating system or change its children's layout.

### Sizing

The phone fills the available width up to 300px. The browser fills its container. Both shrink to fit narrow spaces. Their viewports scroll when content is taller than the frame: `30rem` for the phone and `22rem` for the browser. An overflowing viewport takes keyboard focus so arrow keys can scroll it, even when its content has no buttons or links. Set `--sl-device-frame-height` to change that height, or style `.sl-device-frame-viewport` directly. Add padding inside your own content so it can also run edge to edge.

### Titles and accessibility

`title` is a visible chrome label and truncates when it is too long. The chrome is hidden from screen readers; meaningful headings belong inside the viewport. For a named preview, pass `role="group"` and `aria-label` to the frame. Its children remain readable and keyboard accessible.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Gradient](Gradient.md): CSS draws the basic fields; the ribbon adds a shaded surface when available.
- [Message](Message.md): One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own).
- [Soundwave](Soundwave.md): A voice-level visualisation in six drawings, fed the levels you measure.
- [Thread](Thread.md): A chat log.

## Styles

Classes: `sl-device-frame`, `sl-device-frame-chrome`, `sl-device-frame-dots`, `sl-device-frame-speaker`, `sl-device-frame-title`, `sl-device-frame-viewport`.

Tokens its styles read: `--sl-bg`, `--sl-device-frame-height`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-full`, `--sl-radius-large`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
