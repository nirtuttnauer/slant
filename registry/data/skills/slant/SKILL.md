---
name: slant
description: "Build and edit React UI with Slant (@tutn/slant), TUTN's React component kit: its themed <Slant> root, 163 components and their props, the shared conventions, the --sl-* design tokens and the Sage, Moon, Ember and Paper themes. Use when code imports @tutn/slant or loads slant.css, when the user mentions Slant, a Slant component or theme, or --sl-* tokens, or asks for React UI in a project that uses Slant."
license: MIT
metadata:
  version: "0.19.1"
  homepage: https://tutn.io/lab/slant/docs
---

# Slant

Slant is TUTN's React UI kit, `@tutn/slant` 0.19.1 (MIT): one stylesheet, one themed root, and 163 components that all read the same `--sl-*` tokens. One set of tokens, two platforms.

## When to use it

- The project depends on `@tutn/slant`, imports from it, or links the hosted `slant.css`.
- The user asks for Slant, a Slant component or theme, or `--sl-*` tokens.
- You are adding React UI to a project that already uses Slant: use its components and tokens rather than another kit or hand-made controls.

It is for React on the web. The SwiftUI twin, TUTNKit, reads the same themes ([SwiftUI docs](https://tutn.io/lab/slant/docs/swiftui)).

## Setup

Load the stylesheet once, then wrap the tree in a themed root. Sage is the default theme. Install, peer dependencies, CSS layers and the no-build hosted stylesheet: [setup.md](setup.md).

```tsx
import '@tutn/slant/styles.css'
import { Slant, Button } from '@tutn/slant'

export function App() {
  return <Slant theme="sage">
    <Button variant="primary">Deploy</Button>
  </Slant>
}
```

## The root: `<Slant theme>`

Every component reads the tokens of the nearest `.slant` root, so nothing renders right outside one. `theme` is one of `sage`, `moon`, `ember` and `paper`. A nested root with a theme re-themes its subtree; one without keeps its parent's.

- `dir="rtl"` mirrors the layout, and arrow keys swap.
- `density` (`compact`, `regular`, `comfortable`) moves the whole control-height scale.
- `messages` replaces Slant's own strings ("Dismiss", "Previous month"), merged over the parent root's.

Themes, every token and adding your own theme: [theming.md](theming.md).

## Rules

- **Use a Slant component before writing your own.** Find it in the [index](#components) and read its file before using it: the props there are generated from the source. Do not guess a prop.
- **Every component forwards its ref** to the element it renders, and passes `className`, `style`, `id`, `data-*`, `aria-*` and handlers through to it. Its file says when that element is not the outer one.
- **State props have fixed names.** `value` / `defaultValue` / `onValueChange` for the main value, `checked` / `defaultChecked` / `onCheckedChange` for on and off, `open` / `defaultOpen` / `onOpenChange` for anything that opens. Pass the value and the handler to control a component, or a default (or nothing) to let it keep its own. Actions keep plain names: `onRun`, `onSelect`, `onDismiss`.
- **`tone` is meaning, `variant` is emphasis, `size` is `sm` / `md` / `lg`.** Pick the tone by what it means: `neutral`, `accent`, `success`, `warning` or `danger`. Components with a `tone`: `Button`, `Badge`, `Pixel`, `Chip`, `Alert`, `Progress`, `HoldButton`, `ToggleButton`, `BarPicker`, `CopyButton`, `SplitButton`, `Toast`, `GoalProgress`, `Meter`, `DayGrid`, `RangeMeter`, `Funnel`, `Spinner`, `Avatar`, `Marker` and `Soundwave`. Never set `--sl-tone*` yourself; `tone` sets it through `data-tone`.
- **`label` is only the accessible name**, a plain string; visible text is `children`, `title` or a named slot. Required on `Segmented`, `Slider`, `Progress`, `BarPicker`, `XYPad`, `ContextMenu`, `Menu`, `StatCard`, `GoalProgress`, `PermissionMatrix`, `FilterBar`, `BarChart`, `Meter`, `PlanPicker`, `DayGrid`, `RangeMeter`, `Stat`, `SegmentBar`, `LineChart`, `AreaChart`, `PieChart`, `Heatmap`, `Funnel`, `ScatterChart`, `SpanTimeline`, `Countdown`, `AvatarStack`, `Thread`, `Flow`, `LaneBoard` and `Toolbar`. Optional on `TypingDots`, `CodeInput`, `CommandBar`, `ButtonGroup`, `ToggleGroup`, `CopyButton`, `CheckboxGroup`, `RadioGroup`, `SearchField`, `Rating`, `ThemeSelector`, `Select`, `Combobox`, `TagInput`, `DatePicker`, `TimeField`, `SecretInput`, `Repeater`, `KeyValueEditor`, `ShortcutRecorder`, `DateTimePicker`, `Dialog`, `Drawer`, `ImageViewer`, `Tabs`, `Toaster`, `Stepper`, `Breadcrumb`, `Pagination`, `Tree`, `TableOfContents`, `Sidebar`, `DocumentTabs`, `KeyHints`, `ScrollArea`, `Splitter`, `Carousel`, `Sparkline`, `Calendar`, `MarkdownEditor`, `DiffView`, `FieldDiff`, `JsonTree`, `Spinner`, `Checklist`, `PixelBuddy`, `PromptInput`, `Gradient`, `BrandField`, `PixelField`, `Planet`, `Soundwave`, `Compare`, `Inspector`, `Tracks`, `Workbench`, `CommandDock`, `Loader`, `PixelCube`, `WaveGrid`, `PixelOrbit`, `Helix`, `StackFlip`, `PixelRing`, `StackDrop`, `ScanGrid` and `SquashBounce`.
- **Uniform content takes an array, rich content takes compound parts.** `items`, `options` and `columns` are short and hard to get wrong; parts such as `Tabs.List` and `Menu.Item` take any children. Usage with parts: `ButtonGroup`, `SplitButton`, `Field`, `RadioGroup`, `Popover`, `Dialog`, `Drawer`, `ContextMenu`, `HoverCard`, `Tabs`, `Menu`, `Breadcrumb`, `Tree`, `Sidebar`, `Accordion`, `Splitter`, `Carousel`, `DescriptionList`, `PromptInput`, `TiltCard`, `Toolbar`, `Inspector` and `Workbench`.
- **`asChild` renders your element with the component's look and behaviour**, such as a link or a router's `Link` as a button (`Button` and `ContextMenu`).
- **Tokens only, no raw colours.** Colour comes from the theme: `--sl-bg`, `--sl-surface`, `--sl-surface-2`, `--sl-line`, `--sl-line-strong`, `--sl-text`, `--sl-muted`, `--sl-accent`, `--sl-accent-text`, `--sl-success`, `--sl-warning`, `--sl-danger`, `--sl-chart-1`, `--sl-chart-2`, `--sl-chart-3`, `--sl-chart-4`, `--sl-chart-5`, `--sl-accent-soft`, `--sl-success-soft`, `--sl-warning-soft`, `--sl-danger-soft`, `--sl-line-field`. Never write hex, rgb or named colours in styles around Slant; use `var(--sl-…)` for spacing, radii, type and motion too. To change a colour, change the theme ([theming.md](theming.md)).
- **The slanted pixel is the mark.** It is a small square leaning by `--sl-slant` (`skewX(9deg)`). Use [`Pixel`](components/Pixel.md) or the `pixel` prop (`Badge`) instead of drawing one, and `transform: var(--sl-slant)` to lean your own element the same way.
- **Keep it accessible.** Give icon-only buttons an `aria-label`. Do not convey state by colour alone; write it out. Keep the focus ring (`--sl-focus-ring`): never remove outlines. Each component file lists its keyboard behaviour and accessibility notes; keep them working when you compose. Slant's own strings come from the root's `messages`, and `<Slant dir="rtl">` mirrors the layout.
- **Overrides need no `!important`.** The stylesheet sits in `@layer slant`, so any unlayered rule of yours wins. Keep your element resets (`button { color: inherit }`) in a layer declared first, `@layer base, slant;`. Modifiers are `data-*` attributes, never extra class names.
- **Give data its own text.** Labels, counts and names come from the project, not from the usage snippets in these files.

## Conventions

The full rulebook, from the [Conventions](https://tutn.io/lab/slant/docs/conventions) page.

```tsx
import { Button, Segmented, Switch, Tabs } from '@tutn/slant'

// State: value/defaultValue/onValueChange, checked/defaultChecked/onCheckedChange,
// open/defaultOpen/onOpenChange. Pass the value to control it, or a default to let
// the component keep its own.
<Segmented options={periods} value={period} onValueChange={setPeriod} label="Period" />
<Switch defaultChecked onCheckedChange={save} aria-label="Auto-save" />

// Words: tone is what it means, variant how loud it is, size how big.
<Button tone="danger" variant="primary" size="lg">Delete branch</Button>

// Composition: an array for uniform content, parts for rich content.
<Tabs items={items} label="Task details" />
<Tabs defaultValue="files">
  <Tabs.List label="Task details"><Tabs.Tab value="files">Files</Tabs.Tab></Tabs.List>
  <Tabs.Panel value="files"><FileList /></Tabs.Panel>
</Tabs>

// asChild: render the child element with the component's look and behaviour.
<Button asChild><a href="/docs">Docs</a></Button>

// Every DOM component forwards its ref, and takes className, style and
// any other attribute on its root element.
const ref = useRef<HTMLButtonElement>(null)
<Switch ref={ref} className="settings-switch" data-testid="autosave" />
```

### Refs and attributes

Every component that renders an element forwards its ref to that element and passes `className`, `style` and every other attribute (`id`, `data-*`, `aria-*`, handlers) to it. Where the interesting element is not the outer one, the page says so: Slider's ref and attributes reach its range input.

### State

Stateful components work both ways. Pass the value and a change handler to control them, or a default (or nothing) to let them keep their own. The names are fixed: `value`, `defaultValue` and `onValueChange` for the main value; `checked`, `defaultChecked` and `onCheckedChange` for on and off; `open`, `defaultOpen` and `onOpenChange` for anything that opens. Other state follows the same pattern: Table's `sort`, `defaultSort` and `onSortChange`; Calendar's `month`. Actions keep plain names: `onRun`, `onSelect`, `onDismiss`.

### Words

- `tone` is semantic colour: `neutral`, `accent`, `success`, `warning` or `danger`. It is set once as `data-tone`, and the stylesheet turns it into `--sl-tone`, `--sl-tone-soft` and `--sl-tone-text`.
- `variant` is emphasis or shape: a primary or ghost button, a bar or pixel meter.
- `size` is `sm`, `md` or `lg`, steps on the control-height scale. A root's `density` moves the whole scale.
- `label` is only ever the accessible name, a plain string. Visible text is `children`, `title` or a named slot.

### Composition

Uniform content takes a data array (`items`, `options`, `columns`), which is short and hard to get wrong. Rich content takes compound parts, `Tabs.List`, `Menu.Item` and the like, which accept any children. Where both make sense, the array is shorthand for the parts. `asChild` swaps a component's element for its single child, so a Button can be a link or a router's Link without losing its look, focus ring or handlers.

### Forms

Controls drawn with buttons rather than native inputs (Switch, Segmented, CodeInput, Calendar, Rating, ToggleGroup) render a hidden input when given a `name`, so they submit with a plain form. A Switch submits only while it is on, as a checkbox does. Controls built on a native input (Checkbox, RadioGroup, FileDrop, Slider) pass `name` to it, and their ref and attributes reach that input; `className` and `style` go on the visible wrapper.

### Fields

A [Field](https://tutn.io/lab/slant/docs/field) wires a label, a description and an error to the control inside it, so you never pass ids by hand. Every form control reads it: the control takes the field's id (or keeps its own, which the label then follows), `aria-describedby` lists the description and, while the field is `invalid`, the error, and the field's `invalid`, `disabled`, `required` and `readOnly` reach the control. A prop set on the control itself wins. Group controls (CheckboxGroup, RadioGroup, Rating, ToggleGroup, ThemeSelector) are named by the field's label through `aria-labelledby`, and the items inside them leave the field alone.

### On and off

`checked` is for controls that are a checkbox underneath: Switch and Checkbox. A ToggleButton is a button that stays pressed, so its state is `pressed`, `defaultPressed` and `onPressedChange`, after the `aria-pressed` it sets, and a selectable Chip's is `selected`. Groups of either keep their values as an array: `value` is the list of pressed or checked items.

### Data attributes

Modifiers are data attributes, never extra class names. Booleans are present or absent (`data-open=""`), and the stylesheet tests presence, so `[data-open]` works on any element Slant renders.

### Strings and direction

Slant writes a few strings itself: "Dismiss", "Previous month", the command bar's hints. They come from the root's `messages`, so `<Slant messages={{ dismiss: 'Fermer' }}>` translates them; a prop such as `dismissLabel` still wins for one instance. `<Slant dir="rtl">` mirrors the layout. The stylesheet uses logical properties throughout, and arrow keys swap left and right.

### Overlays

Anything that opens over the page follows the same rules. Anchored layers (Menu, Popover, Tooltip, ContextMenu) render in a portal at the end of the body that carries the root's theme, direction and density, so no `overflow` or stacking context clips them; they flip to the other side when theirs lacks room and slide along it to stay in view. Modal layers (Dialog, Drawer) are native `<dialog>` elements opened with `showModal()`, in the browser's top layer with the rest of the page inert, and an anchored layer opened inside one renders inside it. Escape closes only the topmost layer, and closing puts focus back where it was before opening.

### Styles

The whole stylesheet sits in `@layer slant`. Any rule of yours outside a layer wins over it, whatever its specificity, so overriding Slant never needs `!important`. The other side of that: keep your own element resets, such as `button { color: inherit }`, in a layer declared before Slant's (`@layer base, slant;`), or they restyle Slant's buttons too. Slant styles only its root and its own `sl-*` classes, never bare elements, and never the content you pass in.

### New components

A new component follows all of the above, documents every prop with a JSDoc comment (the API tables on these pages are generated from them), and ships with a story whose play function exercises its keyboard behaviour and passes axe in every theme.

## Components

163 components, by group. Each file has the import, the description, the usage, a props table per export, keyboard and accessibility notes, related components, the tokens its styles read, and links to the docs and the source.

### Primitives

| Component | What it is | Docs |
| --- | --- | --- |
| [Slant](components/Slant.md) | The themed root. | [Theming](https://tutn.io/lab/slant/docs/theming) |
| [Button](components/Button.md) | A clickable control in three variants, five tones and three sizes. | [Button](https://tutn.io/lab/slant/docs/button) |
| [Badge](components/Badge.md) | A small static label: a status, a count, a version. | [Badge](https://tutn.io/lab/slant/docs/badge) |
| [Pixel](components/Pixel.md) | The slanted pixel, the kit's signature shape: a 9° backslant matching the TUTN logo. | [Pixel](https://tutn.io/lab/slant/docs/pixel) |
| [Card](components/Card.md) | A raised surface with a hairline border and the theme's corner radius: an optional header row (the title, then the header), the body, and an optional footer, with hairlines between them. | [Card](https://tutn.io/lab/slant/docs/card) |
| [Input](components/Input.md) | A single-line text field. | [Input](https://tutn.io/lab/slant/docs/input) |
| [Stack](components/Stack.md) | Children in a column with a gap (10px by default). | [Stack](https://tutn.io/lab/slant/docs/stack) |
| [Row](components/Row.md) | Children in a wrapping row, vertically centred, with a gap (8px by default). | [Row](https://tutn.io/lab/slant/docs/row) |
| [Text](components/Text.md) | The kit's text styles. | [Text](https://tutn.io/lab/slant/docs/text) |
| [List](components/List.md) | A plain vertical list of rows: no bullets, no padding. | [List](https://tutn.io/lab/slant/docs/list) |
| [ListItem](components/ListItem.md) | A row with its content spread to both ends. | [List item](https://tutn.io/lab/slant/docs/list-item) |
| [Kbd](components/Kbd.md) | A keyboard key or shortcut hint; the key goes in its children. | [Kbd](https://tutn.io/lab/slant/docs/kbd) |
| [VisuallyHidden](components/VisuallyHidden.md) | Text for screen readers only. | [Visually hidden](https://tutn.io/lab/slant/docs/visually-hidden) |
| [TypingDots](components/TypingDots.md) | Three slanted pixels pulsing in turn, in the current text colour. | [Typing dots](https://tutn.io/lab/slant/docs/typing-dots) |

### Controls

| Component | What it is | Docs |
| --- | --- | --- |
| [Switch](components/Switch.md) | An on/off switch with a slanted pixel knob. | [Switch](https://tutn.io/lab/slant/docs/switch) |
| [Segmented](components/Segmented.md) | A radiogroup of options: a click or the arrow keys choose (selection follows focus, and Left and Right swap under RTL), and Tab reaches only the chosen one. | [Segmented](https://tutn.io/lab/slant/docs/segmented) |
| [Slider](components/Slider.md) | A range input with its label and value in a head row; the track fills to the value. | [Slider](https://tutn.io/lab/slant/docs/slider) |
| [CodeInput](components/CodeInput.md) | One box per digit of a verification code: typing advances, Backspace steps back from an empty box, and pasting fills every box. | [Code input](https://tutn.io/lab/slant/docs/code-input) |
| [Chip](components/Chip.md) | A small chip for status, filters and tags. | [Chip](https://tutn.io/lab/slant/docs/chip) |
| [Alert](components/Alert.md) | An inline notice: a pixel in the tone's colour, a title and body, and an optional action, progress bar, or dismiss button. | [Alert](https://tutn.io/lab/slant/docs/alert) |
| [Progress](components/Progress.md) | A progress bar: determinate with a value, indeterminate without one. | [Progress](https://tutn.io/lab/slant/docs/progress) |
| [Disclosure](components/Disclosure.md) | A heading that opens and closes a panel. | [Disclosure](https://tutn.io/lab/slant/docs/disclosure) |
| [CommandBar](components/CommandBar.md) | A command palette: type to filter, arrows to move, Enter or click to run. | [Command bar](https://tutn.io/lab/slant/docs/command-bar) |
| [HoldButton](components/HoldButton.md) | A button that confirms only when held: press with the primary pointer, or hold Space or Enter, for `duration` and it calls onConfirm once and announces it. | [Hold button](https://tutn.io/lab/slant/docs/hold-button) |
| [ButtonGroup](components/ButtonGroup.md) | Related buttons in one group: spaced apart, or attached into a single bar. | [Button group](https://tutn.io/lab/slant/docs/button-group) |
| [ToggleButton](components/ToggleButton.md) | A button that stays pressed: aria-pressed and data-pressed carry the state. | [Toggle button](https://tutn.io/lab/slant/docs/toggle-button) |
| [ToggleGroup](components/ToggleGroup.md) | A set of ToggleButtons with one tab stop: the arrows move focus between them (they don't press), Home and End jump, Space and Enter press. | [Toggle group](https://tutn.io/lab/slant/docs/toggle-group) |
| [BarPicker](components/BarPicker.md) | A row of columns of slanted-pixel lights, each lit from the bottom up to its level, one of them chosen: a radiogroup over a histogram. | [Bar picker](https://tutn.io/lab/slant/docs/bar-picker) |
| [XYPad](components/XYPad.md) | Two numbers set with one drag across a square field, after react-aria's ColorArea: a group holding two visually hidden range inputs, one per axis, so each axis has its own name and value text. | [XY pad](https://tutn.io/lab/slant/docs/xy-pad) |
| [CopyButton](components/CopyButton.md) | A Button that copies a value and says so: the copy icon turns to a check and the text to "Copied" for a moment, in the same space, so nothing beside it moves. | [Copy button](https://tutn.io/lab/slant/docs/copy-button) |
| [SplitButton](components/SplitButton.md) | A main action and a menu of the others, drawn as one attached control: the action's Button and a chevron menu Button in an attached ButtonGroup. | [Split button](https://tutn.io/lab/slant/docs/split-button) |

### Forms

| Component | What it is | Docs |
| --- | --- | --- |
| [Field](components/Field.md) | A form field: a label, a control, a description and an error, wired together. | [Field](https://tutn.io/lab/slant/docs/field) |
| [Label](components/Label.md) | A form label in the kit's type. | [Label](https://tutn.io/lab/slant/docs/label) |
| [Textarea](components/Textarea.md) | A multi-line text field, styled like Input. | [Textarea](https://tutn.io/lab/slant/docs/textarea) |
| [Checkbox](components/Checkbox.md) | A checkbox: a visually hidden native input inside a <label>, drawn as the slanted square, with its label and description beside it. | [Checkbox](https://tutn.io/lab/slant/docs/checkbox) |
| [CheckboxGroup](components/CheckboxGroup.md) | A group of checkboxes whose value is the list of checked values. | [Checkbox group](https://tutn.io/lab/slant/docs/checkbox-group) |
| [RadioGroup](components/RadioGroup.md) | A radio group on native radios: the arrow keys move and choose (skipping disabled radios), Tab enters at the chosen one, and a form submits the chosen value under `name`, all from the browser. | [Radio group](https://tutn.io/lab/slant/docs/radio-group) |
| [InputGroup](components/InputGroup.md) | One field drawn around an input and its addons: the group takes the border, background, focus and invalid states, and the Input inside goes bare and takes the group's size. | [Input group](https://tutn.io/lab/slant/docs/input-group) |
| [NumberInput](components/NumberInput.md) | A number field: type a number, or step it with the arrow keys, Page Up and Down, Home and End, or the stepper buttons. | [Number input](https://tutn.io/lab/slant/docs/number-input) |
| [SearchField](components/SearchField.md) | A search box: a search icon, the query, and a clear button while there is one. | [Search field](https://tutn.io/lab/slant/docs/search-field) |
| [Rating](components/Rating.md) | A row of slanted pixels to rate with: a radiogroup whose arrows set the rating as they move (Left and Right swap under RTL), Home and End jump, and a click on the current mark clears it. | [Rating](https://tutn.io/lab/slant/docs/rating) |
| [ThemeSelector](components/ThemeSelector.md) | A grid of theme swatches backed by native radios, so the arrow keys move the choice and forms submit it. | [Theme selector](https://tutn.io/lab/slant/docs/theme-selector) |
| [FileDrop](components/FileDrop.md) | A drop zone over a native file input: click it, or focus it and press Enter or Space, to pick files; drag files onto it to drop them. | [File drop](https://tutn.io/lab/slant/docs/file-drop) |
| [Select](components/Select.md) | A select-only combobox: a button showing the chosen option that opens a listbox in a popup, as a native select does. | [Select](https://tutn.io/lab/slant/docs/select) |
| [Combobox](components/Combobox.md) | An editable combobox with list autocomplete: typing filters a list of options under the field, the arrows move through it while focus stays in the input (aria-activedescendant), and Enter or a click chooses. | [Combobox](https://tutn.io/lab/slant/docs/combobox) |
| [TagInput](components/TagInput.md) | A field whose value is a list of tags: removable tags before an input that adds them on Enter, a delimiter or a paste. | [Tag input](https://tutn.io/lab/slant/docs/tag-input) |
| [DatePicker](components/DatePicker.md) | A date field: type a date in the reader's locale, or pick one from a Calendar that the button opens. | [Date picker](https://tutn.io/lab/slant/docs/date-picker) |
| [TimeField](components/TimeField.md) | A time typed into segments: hour, minute and, on a 12-hour clock, the day period, each a spinbutton. | [Time field](https://tutn.io/lab/slant/docs/time-field) |
| [SecretInput](components/SecretInput.md) | A field for a token, key or password: masked until the reveal toggle shows it, in monospace, with an optional copy button. | [Secret input](https://tutn.io/lab/slant/docs/secret-input) |
| [Repeater](components/Repeater.md) | Rows of fields the reader adds, removes and reorders. | [Repeater](https://tutn.io/lab/slant/docs/repeater) |
| [KeyValueEditor](components/KeyValueEditor.md) | Keys and values in rows, built on Repeater: column heads over the rows, each row a key, an optional type and a value, with the row's grip and buttons. | [Key-value editor](https://tutn.io/lab/slant/docs/key-value-editor) |
| [ShortcutRecorder](components/ShortcutRecorder.md) | A field that records a key combination. | [Shortcut recorder](https://tutn.io/lab/slant/docs/shortcut-recorder) |
| [DateTimePicker](components/DateTimePicker.md) | A date and a time of day in one field: a DatePicker and a TimeField side by side, wrapping under each other when narrow. | [Date and time picker](https://tutn.io/lab/slant/docs/date-time-picker) |

### Overlays

| Component | What it is | Docs |
| --- | --- | --- |
| [Popover](components/Popover.md) | A non-modal panel anchored to its trigger: filters, a share sheet, a short form. | [Popover](https://tutn.io/lab/slant/docs/popover) |
| [Tooltip](components/Tooltip.md) | A short description of its trigger, shown on hover and on keyboard focus after a delay, and hidden on leave, blur, a press of the trigger or Escape. | [Tooltip](https://tutn.io/lab/slant/docs/tooltip) |
| [Dialog](components/Dialog.md) | A modal dialog on the native <dialog> element: in the top layer above everything, with the rest of the page inert. | [Dialog](https://tutn.io/lab/slant/docs/dialog) |
| [Drawer](components/Drawer.md) | Dialog's modal on a screen edge: the same behaviour, parts and props, plus the side it slides in from and whether it floats clear of it. | [Drawer](https://tutn.io/lab/slant/docs/drawer) |
| [ContextMenu](components/ContextMenu.md) | Menu's list, opened from a region instead of a button: by a right-click (or a long press) at the pointer, or by Shift+F10 or the menu key below the focused element. | [Context menu](https://tutn.io/lab/slant/docs/context-menu) |
| [ImageViewer](components/ImageViewer.md) | A gallery of thumbnails that opens a lightbox on Slant's Dialog: the image grows out of its thumbnail into the viewer, which steps through the images, zooms at the pointer and pans while zoomed, and shrinks back on closing. | [Image viewer](https://tutn.io/lab/slant/docs/image-viewer) |
| [HoverCard](components/HoverCard.md) | A rich preview of what its trigger points at, a person on a name, a commit on a hash, a page on a link, shown when the pointer rests on the trigger or keyboard focus lands on it. | [Hover card](https://tutn.io/lab/slant/docs/hover-card) |

### Navigation

| Component | What it is | Docs |
| --- | --- | --- |
| [Tabs](components/Tabs.md) | Tabs with automatic activation: the arrows select as they move, Home and End jump, an indicator slides to the selected tab and the panel animates in. | [Tabs](https://tutn.io/lab/slant/docs/tabs) |
| [Menu](components/Menu.md) | A menu button and its dropdown of items, checkboxes, radio groups, submenus and separators, from `items` or from parts. | [Menu](https://tutn.io/lab/slant/docs/menu) |
| [Toast](components/Toast.md) | One toast: a tone pixel, a title and body, an optional action, a dismiss button and a timer bar. | [Toast](https://tutn.io/lab/slant/docs/toast) |
| [Stepper](components/Stepper.md) | Progress steps. | [Stepper](https://tutn.io/lab/slant/docs/stepper) |
| [Breadcrumb](components/Breadcrumb.md) | The path to the current page (APG breadcrumb): a named <nav> around an ordered list. | [Breadcrumb](https://tutn.io/lab/slant/docs/breadcrumb) |
| [Pagination](components/Pagination.md) | Page navigation: a named <nav> around a list of previous, the pages (or "Page 3 of 10" in the compact form) and next. | [Pagination](https://tutn.io/lab/slant/docs/pagination) |
| [Tree](components/Tree.md) | The APG tree view, single selection. | [Tree](https://tutn.io/lab/slant/docs/tree) |
| [TableOfContents](components/TableOfContents.md) | A scroll-spy table of contents: links to the page's sections, with the one the reader is in marked `aria-current="location"` and a marker that slides along the rail to it. | [Table of contents](https://tutn.io/lab/slant/docs/table-of-contents) |
| [Sidebar](components/Sidebar.md) | An app's main navigation: a column of sections, open, as a rail of icons or hidden, that gives way below a breakpoint to a button opening the same content in a Drawer from the start edge. | [Sidebar](https://tutn.io/lab/slant/docs/sidebar) |
| [DocumentTabs](components/DocumentTabs.md) | Tabs for open documents, as in an editor. | [Document tabs](https://tutn.io/lab/slant/docs/document-tabs) |
| [KeyHints](components/KeyHints.md) | A bar of the keys that work right now: each hint is its caps and a label, and a pressable one is a button in a toolbar (one tab stop, arrows between them). | [Key hints](https://tutn.io/lab/slant/docs/key-hints) |
| [ShortcutSheet](components/ShortcutSheet.md) | Every shortcut in a dialog, grouped by where it works, with a search over them. | [Shortcut sheet](https://tutn.io/lab/slant/docs/shortcut-sheet) |

### Layout

| Component | What it is | Docs |
| --- | --- | --- |
| [Accordion](components/Accordion.md) | A group of disclosures: one open at a time, or several with `multiple`. | [Accordion](https://tutn.io/lab/slant/docs/accordion) |
| [Separator](components/Separator.md) | A hairline between pieces of content. | [Separator](https://tutn.io/lab/slant/docs/separator) |
| [ScrollArea](components/ScrollArea.md) | A scrolling div whose edges fade only where more content is hidden past them. | [Scroll area](https://tutn.io/lab/slant/docs/scroll-area) |
| [Splitter](components/Splitter.md) | Two panes and the handle between them: the APG Window Splitter. | [Splitter](https://tutn.io/lab/slant/docs/splitter) |
| [Carousel](components/Carousel.md) | The APG carousel: a scroll-snap track of slides, previous and next buttons, indicators and, with autoplay, a play/pause button. | [Carousel](https://tutn.io/lab/slant/docs/carousel) |
| [PageHeader](components/PageHeader.md) | The top of an app page: an optional breadcrumb, then the eyebrow, title and description in an <hgroup> beside the actions, then whatever sits under them. | [Page header](https://tutn.io/lab/slant/docs/page-header) |

### Data

| Component | What it is | Docs |
| --- | --- | --- |
| [StatCard](components/StatCard.md) | A metric with its label, delta badge, and a sparkline of the recent series; with `progress`, a bar toward a target under the figure. | [Stat card](https://tutn.io/lab/slant/docs/stat-card) |
| [GoalProgress](components/GoalProgress.md) | Work completed beside time elapsed, with a breakdown by state. | [Goal progress](https://tutn.io/lab/slant/docs/goal-progress) |
| [PermissionMatrix](components/PermissionMatrix.md) | A readable or editable table of permissions, with native checkboxes. | [Permission matrix](https://tutn.io/lab/slant/docs/permission-matrix) |
| [IssueCard](components/IssueCard.md) | A readable work item. | [Issue card](https://tutn.io/lab/slant/docs/issue-card) |
| [FilterBar](components/FilterBar.md) | Removable filter conditions, a clear action and space for your filter controls. | [Filter bar](https://tutn.io/lab/slant/docs/filter-bar) |
| [Sparkline](components/Sparkline.md) | A small trend line that draws itself in; a new series replays the draw. | [Sparkline](https://tutn.io/lab/slant/docs/sparkline) |
| [BarChart](components/BarChart.md) | Bars that grow in, for one series or several, grouped or stacked, upright or lying down, drawn on the chart core. | [Bar chart](https://tutn.io/lab/slant/docs/bar-chart) |
| [Timeline](components/Timeline.md) | A history of steps: done items fill their node, waiting ones are muted. | [Timeline](https://tutn.io/lab/slant/docs/timeline) |
| [FileList](components/FileList.md) | A list of FileItems. | [File list](https://tutn.io/lab/slant/docs/file-list) |
| [FileItem](components/FileItem.md) | A file uploading in place: type box, name, status line and progress bar, with Retry on a failed upload and a remove button when asked for. | [File item](https://tutn.io/lab/slant/docs/file-item) |
| [Meter](components/Meter.md) | A read-only level: a 4px bar or a row of slanted pixels lit up to the value, with optional threshold marks that switch the fill's tone once reached. | [Meter](https://tutn.io/lab/slant/docs/meter) |
| [PlanPicker](components/PlanPicker.md) | A list of plans as radio cards: a RadioGroup with variant="card", each plan an item with its note as the description and its price at the inline end. | [Plan picker](https://tutn.io/lab/slant/docs/plan-picker) |
| [Table](components/Table.md) | A sortable table in a scrolling wrapper. | [Table](https://tutn.io/lab/slant/docs/table) |
| [Calendar](components/Calendar.md) | A month date picker. | [Calendar](https://tutn.io/lab/slant/docs/calendar) |
| [DayGrid](components/DayGrid.md) | Days as slanted-pixel dots, one column per week and one row per weekday, each dot sized by its value. | [Day grid](https://tutn.io/lab/slant/docs/day-grid) |
| [RangeMeter](components/RangeMeter.md) | A read-only reading on a fixed scale: a ruler of thin ticks leaning 9° that rise in a hump around the value, lit up to it, with the value written above the peak. | [Range meter](https://tutn.io/lab/slant/docs/range-meter) |
| [Stat](components/Stat.md) | One figure, large: its label above, a unit and a badge after it, a line of description under it. | [Stat](https://tutn.io/lab/slant/docs/stat) |
| [RelativeTime](components/RelativeTime.md) | A time read relative to now ("12 seconds ago", "in 3 days") in a <time> carrying the ISO date, kept current by the page's shared clock (useNow): it re-renders every second while the time is under a minute away, then every minute, then every hour, and not at all while the page is hidden. | [Relative time](https://tutn.io/lab/slant/docs/relative-time) |
| [SegmentBar](components/SegmentBar.md) | One bar split into toned segments, in proportion, from the inline start: a run's tokens by kind, a budget's spend. | [Segment bar](https://tutn.io/lab/slant/docs/segment-bar) |

### Content

| Component | What it is | Docs |
| --- | --- | --- |
| [Prose](components/Prose.md) | Styles for rendered markdown or HTML. | [Prose](https://tutn.io/lab/slant/docs/prose) |
| [MarkdownEditor](components/MarkdownEditor.md) | A markdown textarea with a formatting toolbar. | [Markdown editor](https://tutn.io/lab/slant/docs/markdown-editor) |
| [DiffView](components/DiffView.md) | A line diff of two texts, or of hunks already cut, unified or split, with the changed words marked, light highlighting, folded unchanged runs, +/− totals and keys from change to change. | [Diff view](https://tutn.io/lab/slant/docs/diff-view) |
| [FieldDiff](components/FieldDiff.md) | Two versions of a record, field by field: a table with a row header per field, its before and after values and a Badge saying what changed. | [Field diff](https://tutn.io/lab/slant/docs/field-diff) |
| [DescriptionList](components/DescriptionList.md) | Facts as terms and values: a dl of term-and-value pairs in one or two columns, the term beside its value or above it. | [Description list](https://tutn.io/lab/slant/docs/description-list) |
| [JsonTree](components/JsonTree.md) | JSON as Slant's Tree: a row per value, keyed by its path from the root (`$`, `$.user.tags[2]`), its children rendered only while it is open, and long containers shown a page at a time. | [JSON tree](https://tutn.io/lab/slant/docs/json-tree) |

### Charts

| Component | What it is | Docs |
| --- | --- | --- |
| [LineChart](components/LineChart.md) | Lines through one series or several, drawn on the chart core. | [Line chart](https://tutn.io/lab/slant/docs/line-chart) |
| [AreaChart](components/AreaChart.md) | A LineChart with a soft fill under each line, for one series or several, overlapping or stacked. | [Area chart](https://tutn.io/lab/slant/docs/area-chart) |
| [PieChart](components/PieChart.md) | A donut chart on the chart core. | [Pie chart](https://tutn.io/lab/slant/docs/pie-chart) |
| [Heatmap](components/Heatmap.md) | A contribution grid: a column per week and a row per weekday, each day a slanted pixel on a ramp from the empty surface to the accent. | [Heatmap](https://tutn.io/lab/slant/docs/heatmap) |
| [Funnel](components/Funnel.md) | Counts are visible text in an ordered list. | [Funnel](https://tutn.io/lab/slant/docs/funnel) |
| [ScatterChart](components/ScatterChart.md) | Points on two numeric axes, for one series or several, drawn on the chart core: slanted-pixel squares in the series' colour (the accent for one), over a grid both ways with nice ticks and the axis titles. | [Scatter chart](https://tutn.io/lab/slant/docs/scatter-chart) |
| [SpanTimeline](components/SpanTimeline.md) | Nested spans as offset bars on a time axis: a trace's waterfall, or a read-only Gantt view, on the chart core. | [Span timeline](https://tutn.io/lab/slant/docs/span-timeline) |

### Feedback

| Component | What it is | Docs |
| --- | --- | --- |
| [Spinner](components/Spinner.md) | A small busy indicator built from the slanted pixel: a 2×2 of pixels lit in turn, about once a second, with a fading trail. | [Spinner](https://tutn.io/lab/slant/docs/spinner) |
| [Skeleton](components/Skeleton.md) | A placeholder for content that is still loading: lines of text, a block or a circle. | [Skeleton](https://tutn.io/lab/slant/docs/skeleton) |
| [Shimmer](components/Shimmer.md) | Text with a light band sweeping across it, for work in progress such as "Thinking…". | [Shimmer](https://tutn.io/lab/slant/docs/shimmer) |
| [EmptyState](components/EmptyState.md) | What a view shows when there is nothing in it yet: a quiet mark, a title, a muted description and the next steps, all centred. | [Empty state](https://tutn.io/lab/slant/docs/empty-state) |
| [Countdown](components/Countdown.md) | A timer counting down to a moment, or, given only `from`, up from one. | [Countdown](https://tutn.io/lab/slant/docs/countdown) |
| [ErrorSummary](components/ErrorSummary.md) | A form's errors at its top, each a link to its field (the GOV.UK pattern): a danger-bordered panel with a heading and a list of links, inside an alert so it is read when it appears. | [Error summary](https://tutn.io/lab/slant/docs/error-summary) |
| [SaveStatus](components/SaveStatus.md) | Where an editor stands with its saves: a mark, the state's line, when it last saved, and a retry. | [Save status](https://tutn.io/lab/slant/docs/save-status) |
| [Checklist](components/Checklist.md) | Checks that pass, fail, warn, wait or were skipped, in one list or in groups, under a count. | [Checklist](https://tutn.io/lab/slant/docs/checklist) |

### People

| Component | What it is | Docs |
| --- | --- | --- |
| [Avatar](components/Avatar.md) | An avatar: a photo over its initials, with an optional presence pixel in the corner. | [Avatar](https://tutn.io/lab/slant/docs/avatar) |
| [AvatarStack](components/AvatarStack.md) | Overlapping avatars; every third one takes the accent tone. | [Avatar stack](https://tutn.io/lab/slant/docs/avatar-stack) |
| [PixelBuddy](components/PixelBuddy.md) | A pixel buddy: the slanted pixel as a small character, one per seed, in an identity colour with a face, an accent and an accessory. | [Pixel buddy](https://tutn.io/lab/slant/docs/pixel-buddy) |
| [AvatarEditor](components/AvatarEditor.md) | The pixel buddy editor: a large preview with the name and Randomize, then colour (with a custom colour), expression, accent and accessory. | [Avatar editor](https://tutn.io/lab/slant/docs/avatar-editor) |

### Chat

| Component | What it is | Docs |
| --- | --- | --- |
| [Thread](components/Thread.md) | A chat log. | [Thread](https://tutn.io/lab/slant/docs/thread) |
| [Message](components/Message.md) | One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own). | [Message](https://tutn.io/lab/slant/docs/message) |
| [PromptInput](components/PromptInput.md) | A chat composer: one surface holding the attachments, a field that grows from `rows` to `maxRows` lines, and a bar with the toolbar at the inline start and send at the end. | [Prompt input](https://tutn.io/lab/slant/docs/prompt-input) |
| [CodeBlock](components/CodeBlock.md) | Source with light highlighting, a bar for its language (or a file name) and a copy button, and with wrapToggle a pressed-or-not button that wraps the lines (controlled through wrap and onWrapChange, or not). | [Code block](https://tutn.io/lab/slant/docs/code-block) |
| [Reasoning](components/Reasoning.md) | A model's reasoning, folded under a title: a Disclosure that opens itself while the model thinks, with the title shimmering, and folds itself away when the thought is done. | [Reasoning](https://tutn.io/lab/slant/docs/reasoning) |
| [Sources](components/Sources.md) | The citations behind an answer: a Disclosure, folded by default, titled with the count, over a numbered list of links, each with its site and an optional line from it. | [Sources](https://tutn.io/lab/slant/docs/sources) |
| [AgentPlan](components/AgentPlan.md) | The steps an agent intends to take, as a section named by its heading: the title, a muted "2 of 4 done" line in the root's words, a Stepper of the steps (labelled by the same heading), and the caller's buttons under it. | [Agent plan](https://tutn.io/lab/slant/docs/agent-plan) |
| [AgentTask](components/AgentTask.md) | One step an agent took: a status mark and the title, with the status read after it, a muted detail line, what it did as a Timeline, the tool calls it made as a nested list, and its output, both folded in Disclosures. | [Agent task](https://tutn.io/lab/slant/docs/agent-task) |
| [Marker](components/Marker.md) | An inline note between turns of a conversation: a centred row of a mark, the text and the time, with a hairline running out to each side. | [Marker](https://tutn.io/lab/slant/docs/marker) |
| [AgentApproval](components/AgentApproval.md) | An agent's request to use a tool, inline in a conversation: a strip that says it waits, the tool, what it wants and why, the exact request in a region that scrolls, and three answers. | [Agent approval](https://tutn.io/lab/slant/docs/agent-approval) |
| [AgentQuestions](components/AgentQuestions.md) | Questions an agent asks before it goes on, as a form: one fieldset per question, numbered, with its choices as radio cards (one answer) or checkbox cards (several), a Recommended badge on the suggested ones, and an optional Other choice that reveals a field for the reader's own words. | [Agent questions](https://tutn.io/lab/slant/docs/agent-questions) |

### Media

| Component | What it is | Docs |
| --- | --- | --- |
| [Gradient](components/Gradient.md) | CSS draws the basic fields; the ribbon adds a shaded surface when available. | [Gradient](https://tutn.io/lab/slant/docs/gradient) |
| [Ticket](components/Ticket.md) | Two paper panels share a perforated seam with genuinely transparent notches. | [Ticket](https://tutn.io/lab/slant/docs/ticket) |
| [Receipt](components/Receipt.md) | Only the paper layer is masked, so links and their focus rings stay intact. | [Receipt](https://tutn.io/lab/slant/docs/receipt) |
| [Terminal](components/Terminal.md) | A compact code or command panel with keyboard scrolling and copy feedback. | [Terminal](https://tutn.io/lab/slant/docs/terminal) |
| [DeviceFrame](components/DeviceFrame.md) | The shell is decoration; the content stays live, focusable and readable. | [Device frame](https://tutn.io/lab/slant/docs/device-frame) |
| [BrandField](components/BrandField.md) | A still embossed pixel: no client measurement or animation is needed. | [Brand field](https://tutn.io/lab/slant/docs/brand-field) |
| [PixelField](components/PixelField.md) | A field of slanted pixels. | [Pixel field](https://tutn.io/lab/slant/docs/pixel-field) |
| [NotFound](components/NotFound.md) | An error page's heart: the code as a grid of slanted pixels, a heading that reads the code first, a line of help and a way out. | [Not found](https://tutn.io/lab/slant/docs/not-found) |
| [Planet](components/Planet.md) | The world in slanted-pixel dots on an orthographic globe: a group you turn with the arrow keys or a drag, with markers that are buttons. | [Planet](https://tutn.io/lab/slant/docs/planet) |
| [Soundwave](components/Soundwave.md) | A voice-level visualisation in six drawings, fed the levels you measure. | [Soundwave](https://tutn.io/lab/slant/docs/soundwave) |
| [RollingNumber](components/RollingNumber.md) | A number whose digits roll to their new value, like an odometer: each digit is a column holding a strip of digits, moved to the one it shows. | [Rolling number](https://tutn.io/lab/slant/docs/rolling-number) |
| [TiltCard](components/TiltCard.md) | A card that leans toward a mouse or trackpad pointer: the side under it lifts, a soft light follows it, and TiltCard.Layer children float off the surface by their depth. | [Tilt card](https://tutn.io/lab/slant/docs/tilt-card) |
| [Compare](components/Compare.md) | One picture over another, with a seam between them. | [Compare](https://tutn.io/lab/slant/docs/compare) |

### Editor

| Component | What it is | Docs |
| --- | --- | --- |
| [Flow](components/Flow.md) | A canvas of nodes joined by edges. | [Flow](https://tutn.io/lab/slant/docs/flow) |
| [LaneBoard](components/LaneBoard.md) | Lanes of cards, moved within a lane and between lanes by keyboard or pointer. | [Lane board](https://tutn.io/lab/slant/docs/lane-board) |
| [Toolbar](components/Toolbar.md) | Tools, actions and separators in one tab stop, with one tool chosen at a time. | [Toolbar](https://tutn.io/lab/slant/docs/toolbar) |
| [Inspector](components/Inspector.md) | The settings panel beside an editor's canvas: a rail of icons, each opening a page of titled sections. | [Inspector](https://tutn.io/lab/slant/docs/inspector) |
| [Tracks](components/Tracks.md) | Tracks of clips under a ruler, with a playhead. | [Tracks](https://tutn.io/lab/slant/docs/tracks) |
| [Workbench](components/Workbench.md) | The frame of an editor: a canvas with a toolbar laid over it, an inspector beside it and tracks under it, separated by hairlines. | [Workbench](https://tutn.io/lab/slant/docs/workbench) |
| [CommandDock](components/CommandDock.md) | A small button that opens into a field; asking streams the answer in under it, one row at a time, from the caller's source. | [Command dock](https://tutn.io/lab/slant/docs/command-dock) |

### Loaders

| Component | What it is | Docs |
| --- | --- | --- |
| [Loader](components/Loader.md) | A CSS 3D loader: a centred 3D stage that fills its parent (size the parent), with pointer events off, drawing one of nine figures. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [PixelCube](components/PixelCube.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [WaveGrid](components/WaveGrid.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [PixelOrbit](components/PixelOrbit.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [Helix](components/Helix.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [StackFlip](components/StackFlip.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [PixelRing](components/PixelRing.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [StackDrop](components/StackDrop.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [ScanGrid](components/ScanGrid.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |
| [SquashBounce](components/SquashBounce.md) | Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour. | [Loaders](https://tutn.io/lab/slant/docs/loaders) |

## With the Slant MCP server

If the Slant MCP server is connected (its tools show up as `mcp__slant__…`), prefer `get_component` and `search` over these files: they answer from the same registry, always for the version installed, and `get_component` includes the source. Its seven tools:

- `list_components`: every component with its group and a line on what it is.
- `get_component`: one component: docs, props, usage, accessibility and source; `name` takes any export, any case.
- `search`: components, docs pages, recipes, tokens and props.
- `get_conventions`: the rules every component follows.
- `get_tokens`: every `--sl-*` token with its values.
- `get_themes`: the themes, how to add one, and the theme builder.
- `get_recipe`: Lab recipes with their SwiftUI twins; no name lists them all.

To connect it, see [the MCP server docs](https://tutn.io/lab/slant/docs/mcp).

## Links

- [Slant docs](https://tutn.io/lab/slant/docs)
- [Getting started](https://tutn.io/lab/slant/docs/getting-started)
- [Conventions](https://tutn.io/lab/slant/docs/conventions)
- [Theming](https://tutn.io/lab/slant/docs/theming)
- [Tokens](https://tutn.io/lab/slant/docs/tokens)
- [Style](https://tutn.io/lab/slant/docs/style)
- [Theme builder](https://tutn.io/lab/slant/docs/theme)
- [MCP server](https://tutn.io/lab/slant/docs/mcp)
- [Registry JSON](https://tutn.io/kit/registry.json)
- [Hosted stylesheet](https://tutn.io/kit/slant.css)
- [This skill, hosted](https://tutn.io/kit/skills/slant/SKILL.md)
- [Source on GitHub](https://github.com/nirtuttnauer/slant/tree/main/react)
