# Changelog

## 0.19.1 — 2026-10-31

- **Text fields have an edge you can see.** Input, Textarea, InputGroup, Select, TagInput, TimeField and ShortcutRecorder drew their border in `--sl-line-strong`, which sits at 1.3 to 1.9:1 against the surfaces they sit on. They now use a new token, `--sl-line-field`, mixed 65% of the way from `--sl-line-strong` to `--sl-muted`. It holds 3:1 (WCAG 1.4.11) on bg, surface and surface-2 in every theme, and the token gate checks that. SecretInput takes it through InputGroup; MarkdownEditor's frame, PromptInput's surface and the Command bar's search underline take it too. Every `.slant` root mixes it from its own colours, so a custom theme gets one without setting it.
- **Shimmer with motion reduced** paints its text in plain `--sl-muted`, as it does in forced colours. Before, it kept painting through the gradient with the band parked off the text. It looks the same.
## 0.19.0 — 2026-10-31

Agents and charts (P13), from what Nir's other apps build for themselves: five new components, seven extended ones, and two recipes. No new dependencies, and nothing breaks.

- **New in Chat** (the "People & chat" docs group):
  - **AgentApproval**: an agent's request to use a tool, saying what and why, with the exact request in a scrollable region. Reject, Allow once and Allow always; Enter allows once and Escape rejects. Once answered, it says how, and announces it.
  - **AgentQuestions**: questions an agent asks before it goes on. Each has choices, one or several, with the recommended one marked and chosen to start with, and an optional "Other" answer in the reader's own words. Sending checks every required question, moves focus to the first one missing, and then shows the answers as a summary.
- **New in Charts:**
  - **SpanTimeline**: nested spans as bars on a time axis, for a trace's waterfall or a read-only Gantt view. One tab stop: Up and Down walk the rows, Right and Left open and fold them, and every step is announced. Drag across the plot to zoom into a range; `+`, `-` and `0` zoom by key, Shift+Left and Shift+Right pan, and Show all goes back. `markers` draw lines such as "now", and for a Gantt view with dates, `formatDuration` reads a span's length and `ticks` puts the axis on your own times.
  - **ScatterChart**: points on two numeric axes, one series or several, with axis titles, a legend that shows and hides series, a walk through the points by x, and a data table.
- **New in Data:** **SegmentBar**, one bar split into toned segments, with a legend that lists each value and share, and a total. With `total`, the rest of a larger whole stays empty, the header reads "310 of 500 USD", and the legend says what remains. Hovering a segment or its legend row lights both.
- **Extended:**
  - **AgentTask**: `subtasks`, the tool calls a task made, nested and folded under "Subtasks, 2 of 5 done".
  - **PromptInput**: `triggers`. Typing `@`, or `/` at the start, opens a menu of choices while the field keeps focus; the arrows move through it, Enter or Tab picks, and Escape closes it before it stops a reply. Picking one inserts an atomic chip, drawn behind the text, which Backspace removes whole (`chips`, `onChipsChange`). With triggers or chips, `onSubmit` gets a second argument, `{ chips }`.
  - **LineChart** (and AreaChart): `x` for a numeric x-axis (`formatX`), axis titles (`xLabel`, `yLabel`), a legend whose buttons show and hide series (`hidden`, `onHiddenChange`; the last one showing stays), and a `crosshair` readout on both axes. Tooltips with several rows are now only as wide as their widest row.
  - **BarChart**: `orientation="horizontal"`, negative values that grow the other way from zero, interval whiskers (`low` and `high`, or `intervals` on a series), and `valueLabels`.
  - **Meter**: `thresholds`, each with a tone the fill takes once the value reaches it, and `estimated`, drawn hatched and read as estimated.
  - **Carousel**: `autoplay` (`playing`, `onPlayingChange`). It wraps from the last slide to the first, pauses while hovered, while focus is inside, off screen and in a hidden tab, starts stopped under reduced motion, and always shows a play and pause button first in the tab order. While it rotates, the slides aren't announced.
  - **Avatar**: `tone="tint"`, one of five tints picked from the name, so a person keeps theirs everywhere (`tint` picks one yourself). `name` is optional: without one, the avatar is a dashed "Unassigned" placeholder.
- **Recipes:** the Assistant now asks for approval before it runs a command and asks questions before it starts, and its composer has `@` and `/` menus. A new **Run detail** shows one run: its status and freshness, time by phase as a SegmentBar, its budget as a Meter, loss against step as a numeric LineChart, and its trace as a SpanTimeline. Both have SwiftUI twins.
- **Chart core** (internal): `linearScale` can leave zero out or take a fixed domain, `useChartWalk` can walk positions with Up and Down, series can carry intervals, the legend can toggle series, and there are parts for numeric x ticks, axis titles and readouts.

## 0.18.0 — 2026-10-31

App shell and navigation: five components for an app's frame, five extensions, and an "App shell" recipe with a SwiftUI twin. No new dependencies, and nothing breaks.

- **New in Navigation:**
  - **Sidebar**: an app's main navigation. It has `Sidebar.Section`s of `Sidebar.Item`s (an icon, a label, a count, `aria-current`), plus `Sidebar.Header` and `Sidebar.Footer` outside the `<nav>`.
    - A controllable `mode`: `open`, `icons` (a rail, each label in a tooltip) or `hidden`.
    - Below a breakpoint (`collapse`: sm, md, lg, always or never) a button opens the same content in a Drawer. The drawer's content mounts on first open and is focused on the current item, and choosing an item closes it.
    - The current item scrolls into view inside the column, never the page.
    - The docs' own contents column now runs on it.
  - **DocumentTabs**: tabs for open documents.
    - Arrows move focus and Enter or Space selects. Delete, a middle click or the close control closes a tab, and focus moves to the tab that takes its place.
    - Alt+Arrow keys or a drag reorder the tabs, and the move is announced.
    - An open-tabs menu reaches the tabs that don't fit, a button adds one, and a dot marks unsaved changes.
    - The app owns the tabs: `onClose`, `onAdd` and `onReorder` are requests it carries out, and ⌘W and ⌘T stay with it.
  - **KeyHints**: a bar of the keys that work right now, built from a `Shortcut[]` list.
    - The caps show in each platform's glyphs (⌘ on Apple, Ctrl elsewhere), and screen readers hear the key names.
    - Each hint is pressable, in a one-stop toolbar. A secondary tier is muted and steps aside when the bar is narrow.
    - `bindKeys` runs the shortcuts from the keyboard too, leaving typed text and open modals alone.
  - **ShortcutSheet**: the same list in a Dialog, grouped by where each shortcut works, with search. The result count is announced.
- **New in Layout:** **PageHeader**, a page's eyebrow, title, description and actions, with a breadcrumb above and a heading `level` you choose. The actions wrap under the title when the header is narrow. It is a plain `div`, so it never adds a second banner landmark.
- **Extended:**
  - **Tree**: `loadChildren` loads a parent's children the first time it opens. While the load is pending the parent has `aria-busy`. If it fails, a Retry row appears and the failure is announced. Rows also take a `status` (read in the name) and `actions` (shown on hover and focus, kept out of the tab order).
  - **Table**:
    - `layout="stack"` turns rows into labelled records below 36rem, with explicit table roles.
    - `renderExpanded` adds expandable detail rows, which can be controlled.
    - `groupBy` draws group bands, and rows sort within their band.
  - **FilterBar**: saved views. A view picker, then, while `modified`, a "Modified" badge that is announced, plus Reset and Update.
  - **Breadcrumb**: a `status` segment after the last crumb, such as "Saved", in a live region.
  - **ListItem**: `stack` puts the second end under the first when the row is narrower than 20rem.
- **Recipe:** "App shell". It combines Sidebar, DocumentTabs, a PageHeader with a Breadcrumb and its status, a Splitter, and KeyHints with a ShortcutSheet behind "?". It has a SwiftUI twin.
- **Fixes:**
  - `useReorder` names the item that moved, not the one that used to be in its place.
  - On the site, the `h1` reset sits under Slant's layer, so a Slant heading keeps its own size.

## 0.17.0 — 2026-10-31

Forms and editing state, from the editors in Nir's own apps: seven components, three extensions and an "Entry editor" recipe with a SwiftUI twin. No new dependencies, and nothing breaks.

- **New in Forms**, each with its own page:
  - **Repeater**: rows of fields you add, remove and reorder, by the move buttons (Alt+Arrow keys there move several places), or by dragging the grip. `min` and `max` hold the count, each row's fields sit in a FieldReset, and every change is announced.
  - **KeyValueEditor**: keys and values in rows, on Repeater. Keys must be unique, and a value can be text, a number, yes or no, or JSON, each checked once its cell loses focus. With `name` it submits the pairs as one JSON object (`{}` when there are none).
  - **ShortcutRecorder**: press it, then the keys. It shows the combination as key caps for the platform, stores it as `"Mod+Shift+K"`, and refuses combinations the browser keeps, ones already taken and bare letters, saying why. Escape cancels, Backspace clears, and Tab moves on. `KeyCombo`, the type its `validate` takes, is now exported.
  - **DateTimePicker**: a DatePicker and a TimeField as one field, with `min` and `max` across both, and the reader's time zone under it.
- **New in Feedback:**
  - **ErrorSummary**: a form's errors at its top, each a link that scrolls to its field and focuses it. It takes focus on each submit that fails.
  - **SaveStatus**: saved, saving, unsaved, offline, changed elsewhere or failed, with when it last saved and a Retry. It is always as wide as its longest state, and announces only the outcomes.
  - **Checklist**: checks in groups that pass, fail, warn, wait or were skipped, each with a reason, a next step and an evidence link, under a count.
- **Extensions:**
  - **Stepper**: a `status` per step (complete, current, failed, skipped or upcoming), so steps can finish out of order or fail, plus a `body` and an `action` per step. `current` works as before.
  - **Dialog**: `acknowledge` adds a checkbox to the footer, and the new `Dialog.Confirm` stays disabled (`aria-disabled`, still focusable) until it is ticked; it resets each time the dialog opens. Drawer has `Drawer.Confirm` too.
  - **FileDrop**: `scope="window"` shows a drop overlay over the whole window while files are dragged over the page, and takes a drop anywhere through the same rules. Use one per page.
  - **Key combinations** read a letter by its key's position when Alt, Ctrl or ⌘ makes it type another character, so ⌥K on a Mac is Alt+K, not Alt+˚. This reaches `matchesCombo` and everything built on it.
- **Recipe:** "Entry editor", an edit form with a MarkdownEditor body, a Repeater of links, a scheduled publish, an ErrorSummary on a failed publish, and a sticky action bar with the autosave status. It has a SwiftUI twin.


## 0.16.0 — 2026-10-31

Content: rendered text and its changes, from the scan of Nir's own apps (phase 10). Six components in a new Content group, two extensions, five icons and a recipe. No new dependencies, and nothing breaks.

- **New in Content** (a docs group after Data), each with its own page:
  - **Prose**: the styles for rendered markdown or HTML, and `proseComponents`, an element map for any renderer with a `components` prop, such as react-markdown. Code fences become CodeBlocks, tables scroll in Table's look, `kbd` is Kbd, rules are Separators, and task lists are named checkboxes. Slant still ships no parser. `createProseComponents({ code })` builds the map with your own code renderer, and `ProseCode` is the CodeBlock part on its own. The element rules are zero-specificity and skip Slant components inside, so a CodeBlock in Prose looks like one outside. The site's Markdown now renders through Prose and the map, with its own look.
  - **MarkdownEditor**: a Textarea with a formatting toolbar for bold, italic, link, code, lists, quote and an image through `onImage`. Each tool inserts at the selection, unwraps when pressed again, and keeps the browser's undo. ⌘B, ⌘I and ⌘K (Ctrl elsewhere) work in the text. With `renderPreview`, a Write/Preview switch draws the preview through your own renderer, and the hidden textarea still submits.
  - **DiffView**: a line diff of `before` and `after`, or of `hunks`, unified or split. It has line numbers, marks on the words that changed, +/− totals and light highlighting. Unchanged runs fold behind "Show N unchanged lines". The bar's buttons and Alt+↑ / Alt+↓ move between changes and announce "Change 2 of 5". `renderLineAction` and `renderLineAfter` hold line comments.
  - **FieldDiff**: two versions of a record, field by field: before, after and a change badge, with the unchanged rows hidden on request. Each row stacks into a block in a narrow container.
  - **DescriptionList**: terms and values in one or two columns, inline or stacked, with nested groups, a copy button per value, and "Not set" where a value is missing.
  - **JsonTree**: JSON on Tree, with typed values, open to `defaultExpandDepth`. Each row has a menu (its ⋯ button, Shift+F10 or the menu key) to copy the value, the path (`$.user.tags[2]`) or the JSON. Long arrays show 100 at a time.
- **Extensions:**
  - **Terminal** reads ANSI colour (`ansi`, on by default): SGR colours map to the theme's tokens, and copying leaves the escapes out. `exitCode` adds a pill, and `fold` keeps the first and last 20 lines of long output behind a "Show N hidden lines" button.
  - **CodeBlock** takes `startLine` for a snippet's first line number. `wrapToggle` adds a wrap button to the bar, and `wrap` can now be controlled (`defaultWrap`, `onWrapChange`).
- **Icons:** `BoldIcon`, `ItalicIcon`, `ListOrderedIcon`, `QuoteIcon` and `WrapTextIcon`, with SF Symbol twins. That makes 85.
- **Recipe**, with a SwiftUI twin: **Code review**, a changed-files list with +/− counts and reviewed marks, DiffView with line comments, and a "Send round" confirmation.

## 0.15.0 — 2026-10-31

The first of five releases built from Nir's own apps (Hearth, ModelAnvil, MossCMS, OpenEbook, Aftur, Skyline, FreeCode, agent-manager, Last Muster): five components and six extensions they all reach for, plus the shared pieces the next four releases build on. No new dependencies, and nothing breaks.

- **Controls:**
  - **CopyButton**: copies a value and says Copied without changing width. Where the page has no clipboard, it is unavailable and says so; given a `fallback`, it selects that element's text for the reader to copy instead.
  - **SplitButton**: a main action and a menu of the others in one attached control, with two tab stops. Alt+ArrowDown on the action opens the menu, and `actionDisabled` disables the action alone.
- **Forms:** **SecretInput**, a token or key field, masked until its reveal toggle is pressed, with an optional copy button. The caret and selection survive the reveal.
- **Overlays:** **HoverCard**, a rich preview that opens when the pointer rests on its trigger or keyboard focus lands on it, stays open while hovered, and is reachable with Tab. Neighbouring cards open at once while one is showing.
- **Data:** **RelativeTime**, a time read as "12 seconds ago" in the reader's language, kept current by one shared clock per page, with the full date in a tooltip. With `staleAfter` it turns to the warning colour once old.
- **Toast** takes an `action`, such as Undo, shown as a button and read after the body. Toasts with an action stay twice as long.
- **Countdown** counts up from `from`, for elapsed time; `to` is now optional.
- **Select, Combobox and CommandBar:** disabled options and commands can say why (`reason`), shown under them and read as their description.
- **Menu:** `Menu.Group sticky` keeps a group's heading in view while the menu scrolls, and `maxHeight` caps a menu's height.
- **Fixes:**
  - An `asChild` trigger's ref no longer drops to null for a moment on each render, so focus returns to it when a layer closes. This affected Popover's `asChild` trigger too.
- **For contributors:** new internals that later releases build on: `useClipboard`, `useNow`, `useHoverIntent`, `useReorder`, keyboard shortcuts as data (`keys.ts`) and a Myers diff with word marks and hunks (`diff.ts`), unit-tested in `shared/slant-internals.test.mjs`. The coverage report has a third list, the gaps found in Nir's apps (`shared/slant-reference-projects.mjs`).

## 0.14.1 — 2026-10-31

- **Carousel lands on the slide you chose, even on a busy page.** A main thread held up by other work for more than 150 ms in the middle of a move used to look like the end of it. Carousel then reported the slide the track seemed to be on, often the one it had left, and reported each slide it passed on the way. The pause now has to show in two frames before the track counts as still. A move undone before its first frame, such as Right then Left at once, now stops its scroll; before, the track went on to the slide the reader had left. A move cut short finishes with a jump. If the reader scrolls the track themselves (pointer, touch or wheel), it stays where they leave it.

## 0.14.0 — 2026-10-31

Surfaces from the site's Hallmark redesign: eleven components for work views, charts and paper-like panels, each with a docs page. No new dependencies, and nothing breaks.

- **Data:**
  - **GoalProgress**: work done beside time elapsed as two meters, an optional summary, and a breakdown by state as a strip with a readable legend. It never judges health from the two numbers itself.
  - **PermissionMatrix**: a table of resources against actions. It reads as ticks and dashes with spoken "allowed" or "denied", or, with `onPermissionChange`, as native checkboxes. It scrolls sideways when narrow.
  - **IssueCard**: a compact work item with a serial, status, priority, tags, an assignee, a due date and subtask progress.
  - **FilterBar**: removable condition chips, a clear-all button and room for your own filter controls. After a removal, focus moves to the next chip.
- **Charts:** **Funnel**, conversion steps as an ordered list with each count, the change from the step before, and the largest drop marked. The bars are decoration; the list carries the data.
- **Media & motion:**
  - **Gradient**: a grainy colour field as stepped columns, a glow, a low horizon, or a flowing ribbon drawn on a canvas. It pauses off screen and in a hidden tab, and is still under reduced motion.
  - **Ticket**: a notched pass with a media panel, content, a perforated seam and a footer. The media moves above the content when the container is narrow.
  - **Receipt**: numbered lines with dotted leaders and a total, on a torn edge.
  - **Terminal**: a code or command panel that scrolls by keyboard and announces when its copy button worked.
  - **DeviceFrame**: phone and browser shells around live content that stays focusable.
  - **BrandField**: the slanted pixel embossed into the surface, with faint construction lines.

## 0.13.1 — 2026-10-31

- **Tab past a Calendar** inside a Popover or a Dialog. Elements with a negative `tabIndex`, such as a Calendar's other days, no longer count as tab stops in the overlays' focus handling. Tab from the Calendar's focused day now closes a Popover and moves on to the control after its trigger. In a Dialog or a Drawer it goes round to the first control. Before, it left the page. DatePicker had worked around this on its own and now uses the shared fix.

## 0.13.0 — 2026-10-31

Chat, AI and media: the last planned phase. Seven chat components, a before/after slider, actions under an answer, a way back to the newest message, and two recipes. **Message's root is now a `<div>`**, and the bubble moved to an inner element; see the end.

- **New in Chat** (the "People & chat" docs group), each with its own page:
  - **PromptInput**: a composer that grows from one line to five, then scrolls.
    - Enter sends and Shift+Enter breaks the line. An IME that is still composing never sends.
    - While `busy`, the send button becomes Stop (`onStop`, or Escape in the field). It is the same button, so focus stays on it.
    - A `toolbar` slot, with two parts for it: `PromptInput.Attach` (a file picker behind a paperclip) and `PromptInput.Models` (a Menu of models).
    - `attachments` are listed above the field as FileItems, each removable.
  - **CodeBlock**: source with light highlighting for TS/JS/JSX, Swift, CSS, JSON, HTML and shell, a language or file label, and a copy button that announces when it has copied. Line numbers and wrapping are options. The code stays left to right under `dir="rtl"`. It is the highlighter the Lab's code views used, lifted into Slant; the Lab's CodeView now wraps it and draws Slant's icons instead of lucide's.
  - **Reasoning**: a Disclosure for a model's thinking. While `thinking`, its title shimmers and the panel opens to show the reasoning as it streams in. When the thought ends, the panel folds itself away and the title says how long it took. A reader who toggled it while it was thinking keeps it as they left it.
  - **Sources**: the citations behind an answer, folded under "3 sources". The numbered list matches citations by position, and each link shows its site.
  - **AgentPlan**: the steps an agent intends to take, on Stepper, with a progress line ("2 of 4 done") and a slot for Approve or Edit.
  - **AgentTask**: one step an agent took: a status mark, the status read after the title, what it did as a Timeline, and its output folded under a toggle. A failed task opens its output, and a finish is announced.
  - **Marker**: an inline note between turns ("Switched to Deep"), with a mark in its tone and an optional time.
- **New in Media & motion:** **Compare**, a before and after with a seam.
  - The seam's grip is a slider. The arrow keys move it the way they point, in either direction of text; Page Up and Page Down move it ten steps; Home and End show all of one side.
  - Pressing anywhere on the frame moves the seam there and drags it.
  - It can be horizontal or vertical, has optional captions that the seam covers as it passes, and takes an `aspectRatio`.
- **Extensions:**
  - **Thread** shows a "Jump to latest" button while the reader is scrolled up. It sits beside the log, not inside it, so the log never announces it. Pressing it scrolls to the newest message and moves focus to the log.
  - **Message** takes actions under an assistant answer: `copyable` (with `copyText`), `onRetry`, a good/bad rating (`rating`, `defaultRating`, `onRatingChange`; pressing the chosen one again clears it) and more `actions`.
  - **FileItem** takes `onRemove` (and `removeLabel`) for a remove button.
  - **Menu** takes `triggerProps` (`variant`, `size`) for a quieter trigger.
- **Icons:** `SparklesIcon`, `StopIcon`, `ThumbsUpIcon` and `ThumbsDownIcon`, with SF Symbol twins. That makes 80.
- **Recipes**, each with a SwiftUI twin:
  - **Assistant**, rebuilt on PromptInput, Reasoning, Sources, CodeBlock, Message's actions and Marker: a model picker, attachments, stop, retry and rate.
  - **Before / after**, new: one slanted-pixel scene drawn twice from the same data, the draft and the finished render, on Compare.

**Migrating.** Message used to render a `<p>` that was the bubble. Its root is now a `<div class="sl-message">` that keeps the alignment, and the bubble is `.sl-message-bubble` inside it, so an answer can hold block content such as a CodeBlock. Its ref is an `HTMLDivElement`. Move any CSS that restyled the bubble through `.sl-message` to `.sl-message-bubble`. Thread's log is now wrapped in a `.sl-thread-frame`: its ref, className and style still reach the log, but a layout that sized the Thread through flex or grid should size the frame.

## 0.12.0 — 2026-10-31

Pickers: the rest of phase 3. Five form controls that open a list or a calendar, a lightbox, and two recipes, built on 0.6.0's overlay internals with no new dependencies. Nothing breaks.

- **New form controls**, in the Forms group with a docs page each. Every one takes Field wiring, `size`, `invalid` and a `name` that submits through a hidden input, and opens its popup in a portal that works inside a Dialog or a Popover:
  - **Select**: a button that opens a listbox of `options` (WAI-ARIA's select-only combobox). Focus stays on the button. The arrows, Home and End, the Page keys and typeahead move through the options; Enter or Space chooses; Escape and Tab close without choosing. A click on its Field label only focuses it, as with a native select.
  - **Combobox**: an input that filters its `options` as you type and points at the active one with `aria-activedescendant`. `filter={false}` and `loading` hand the filtering to an async source, and `allowCustom` keeps free text. The result count is announced as the list changes. Leaving the field puts the chosen option's text back.
  - **TagInput**: a value that is a list of tags, typed into one field. Enter or a delimiter adds a tag, a pasted list adds each piece, Backspace removes the last tag, and the arrow keys reach each tag's remove button. `suggestions` turns the input into a combobox; `validate`, `max` and `allowCustom={false}` limit what can be added. Each tag submits as its own hidden input.
  - **DatePicker**: a date typed in the locale's own order and separators, or as ISO, or picked from Calendar in a popup anchored to the field. `min`, `max` and `isDateDisabled` apply to both. Text that isn't a date marks the field invalid and announces the expected format.
  - **TimeField**: hours and minutes as spinbutton segments, on a 12- or 24-hour clock. The day period and the segment order come from the locale. Digits auto-advance and the arrows step (by `minuteStep`). The value is a 24-hour `"HH:mm"` string.
- **ImageViewer**, in Overlays: a gallery of thumbnails that opens a lightbox on Dialog.
  - Opening, the image grows out of its thumbnail; closing, it shrinks back. Under reduced motion it fades.
  - The arrow keys and the buttons step through the images, mirrored under RTL.
  - It zooms by buttons, keys, double-click and Ctrl+wheel, and pans while zoomed.
- **Calendar** gains `min`, `max` and `isDateDisabled`. Days it can't pick are dimmed and `aria-disabled` but still reachable by the arrow keys, and the month buttons stop at the limits.
- **CommandBar** now takes its stepping and option ids from the listbox helpers the pickers share. Its behaviour is unchanged.
- **Recipes**, each with a SwiftUI twin:
  - **Feedback**: a Dialog with a Textarea well, a character count and a screenshot option. It is shown on the Textarea page.
  - **Schedule**: a date, a start time, a duration and a repeat, checked on submit and read back as a sentence. It is shown on the Date picker page.

## 0.11.0 — 2026-10-30

Editor and canvas: an `editor` group from PanelUI's web gallery, redrawn around the slanted pixel, an XY pad, and an "Editor" recipe with a SwiftUI twin.

- **Workbench** frames an editor: a toolbar over the canvas, an inspector beside it, tracks under it. It stacks below 640px of its own width, and with `resizable` its regions sit in two Splitters.
- **Flow**: nodes joined by links that can be directed, dashed or animated. Drag, wheel and pinch pan, zoom and move nodes; from the keyboard, the arrows move the focused node, `+` and `-` zoom and Shift+1 fits. Screen readers get a text outline of the links.
- **Toolbar**: one tab stop over tools, actions and separators, with one tool chosen at a time on a sliding pill.
- **Inspector**: a rail of icons on vertical Tabs, each opening a page of sections and rows.
- **Tracks**: clips under a ruler, and a playhead you scrub or move as a slider.
- **LaneBoard**: lanes of cards. Drag them, or press Space to pick one up, the arrows to move it and Space to drop it; every move is announced.
- **CommandDock**: a button that opens into a field, with the answer streaming in underneath, row by row, from an async iterable.
- **XYPad**: two values set with one drag, each axis a hidden range input with its own value text.

## 0.10.0 — 2026-10-30

Feedback, status and charts. Ten new components and a chart core that every chart shares, so walking a chart with the keyboard works and sounds the same everywhere. **BarChart's keyboard model changes**; see the end.

- **The chart core** (internal) draws at the plot's measured width, one unit per pixel, so hairlines and text stay crisp.
  - Its parts: scales, a value axis with hairline gridlines, category labels that thin out to fit, a tooltip, a legend, a text summary and a data table.
  - **One tab stop per chart.** The arrow keys walk a cursor through the data, and every step is spoken through the root's live region.
  - **Text alternatives.** The plot is described by a summary (its range, then each series' highest and lowest value). The full data is a table that screen readers can browse; `table` shows it to everyone.
  - **Physical.** Charts never mirror under `dir="rtl"`.
- **Series colours**: `--sl-chart-1` to `--sl-chart-5`, one set per colour scheme.
  - They are checked for colour-blind separation and lightness against every theme's surface.
  - Series take them in order and never cycle.
  - On Paper three slots sit under 3:1, so every multi-series chart also carries a legend and a table.
  - TUTNKit's `TUTNTheme` gains `chart`.
- **Charts:**
  - **LineChart** and **AreaChart** (overlapping or stacked): one series or several. A `null` value breaks the line. They have a crosshair, dots with a surface ring, and Up and Down to move between series.
  - **PieChart**: a donut drawn from 12 o'clock. The centre reads the total, or the slice under the cursor. A legend shows shares. Past five entries, the rest fold into "Other".
  - **Heatmap**: a contribution grid of slanted-pixel days, with a colour ramp from the theme's accent. A readout and a Less–More key sit under the grid. Up and Down move a day, Left and Right a week.
  - **BarChart**, rebuilt on the core: grouped and stacked bars (`categories`, `series`, `variant`), an optional value axis (`yAxis`), the data table, and a controllable cursor (`active`, `onActiveChange`).
- **Feedback:**
  - **Spinner**: a 2×2 of slanted pixels lit in turn. Button's `loading` state now shows it in place of the typing dots.
  - **Skeleton**: placeholder text lines, blocks and circles, always hidden from assistive technology.
  - **Shimmer**: text with a light sweeping across it, for work in progress. It stays real text.
  - **EmptyState**: a title, a line of help and actions, with a slanted-pixel mark.
  - **Countdown**: a `timer` counting down to a moment. It renders a stable placeholder on the server, and announces when it reaches zero.
- **HoldButton**: press and hold to confirm, with the wait drawn as a slanted-pixel fill. Releasing early drains it, a plain click or key tap does nothing, and the confirmation is announced.
- **Extensions:**
  - **Progress** without a `value` is indeterminate.
  - **Timeline** takes `orientation="horizontal"`.
  - **Avatar** takes an image (`src`) and falls back to its initials, which it can now derive from `name`.
  - **AvatarStack** opens up. When `max` hides people, the "+N" bubble is a button that shows everyone in a list underneath (`open`, `defaultOpen`, `onOpenChange`). `expandable={false}` keeps the static bubble.
- **Lab recipes**, each with a SwiftUI twin:
  - "Usage dashboard": stat cards, a line chart, a heatmap and a donut.
  - "Loading and empty states": skeletons, shimmer, a spinner and an empty state.

**Migrating.** BarChart used to be a list of bars, each its own tab stop with its own name. Now the whole chart is one tab stop named by `label`, and the walk is announced. Its tooltip is visual only and no longer a `status` region; tests that looked for `listitem` bars or `role="status"` should look for the chart's group and the announcer.

## 0.9.0 — 2026-10-30

One `Loader` for all nine figures, and a docs page for every component.

- **Loader** takes a `variant`: `pixel-cube`, `wave-grid`, `pixel-orbit`, `helix`, `stack-flip`, `pixel-ring`, `stack-drop`, `scan-grid` or `squash-bounce`. `loaderVariants` lists them in that order, and the stage carries `data-variant`. Without a variant, Loader is still the bare stage around its children.
- **Deprecated:** `PixelCube`, `WaveGrid`, `PixelOrbit`, `Helix`, `StackFlip`, `PixelRing`, `StackDrop`, `ScanGrid` and `SquashBounce`. Each is now an alias of `<Loader variant>` that still forwards its ref to the stage, and a later release removes them. Replace `<Helix />` with `<Loader variant="helix" />`.
- **SwiftUI.** `SlantLoader(variant:)` draws any of the nine twins from one view. `SlantLoaderVariant` uses the web variants' names as its raw values.
- **Docs:**
  - Every component has its own page: a demo, usage, props, keyboard and accessibility notes, and related pages. Pixel, Chip, Stack, Row, Card, Text, List, ListItem, Kbd, VisuallyHidden, Sparkline, FileItem, AvatarStack, Message, TypingDots, Label, CheckboxGroup and ToggleGroup used to share a page. A test now keeps it that way; only the deprecated loader figures share the Loader page.
  - Layout & text is now a guide that links to each piece.
  - A sidebar lists the guides, then every component from A to Z. On phones a Contents button opens it in a Drawer, on the current page.
  - The Lab's loaders are one Loader piece with a variant switcher.
  - This changelog page shows the latest three releases in full and folds the earlier ones.

## 0.8.0 — 2026-10-30

Pixel and motion: the playful pieces from PanelUI's web gallery, redrawn around the slanted pixel, and Hearth's pixel buddies. Every animated piece pauses off screen and in a hidden tab, and draws a composed resting frame under reduced motion. Nothing here breaks the API.

- **Media and motion**, a new group:
  - `PixelField`: a surface of slanted pixels, lines or crosses, flat or on a tilted plane, with a light that follows the pointer and a ripple on click. The site's home page now draws this one, in its own colours.
  - `NotFound`: an error code in slanted pixels (its own 5×7 font, 0–9 and A–Z) that step aside from the pointer, with a heading, a description and a way out.
  - `Planet`: the world as slanted-pixel dots on a globe you turn by dragging or with the arrow keys, with focusable markers. The orthographic projection is Slant's own; the land mask is 2.7 KB of data derived from Natural Earth's public-domain 1:110m land (`scripts/build_land_mask.mjs`).
  - `Soundwave`: capsules, bars, a line, dots, spokes or rings, drawn from levels the caller supplies. Slant never opens the microphone.
  - `RollingNumber`: digits roll to their new value; screen readers get only the final value.
  - `TiltCard` and `TiltCard.Layer`: a card that leans towards a mouse, with layers that move by depth. It holds still on touch screens and under reduced motion.
- **Data:**
  - `DayGrid`: days as slanted-pixel dots sized by value, a grid with a full keyboard walk and selection, and a text summary.
  - `RangeMeter`: a ruler of ticks that rises around the value, with the number above it, as `role="meter"`.
  - `Stat`: one large figure with its label, unit, badge and description.
  - `StatCard` takes `progress={{ value, target }}`: a meter under the figure and a caption ("72% of 1,000"), for a KPI.
- **Controls:** `BarPicker`, columns of lights with one picked: a radiogroup with roving focus and a form value.
- **People:** `PixelBuddy` and `AvatarEditor`, ported from Hearth. The same seed always draws the same buddy; a saved `AvatarCustomization` picks the colour (from the documented `buddyPalette`, or any hex), face, accent and accessory. `seededBuddy` and `buddySpec` are exported.
- **Recipes**, each with a SwiftUI twin: "Activity" (DayGrid, Stat, RollingNumber, the KPI StatCard and RangeMeter) and "Buddy editor" (AvatarEditor and PixelBuddy). TUTNKit's `PixelBuddyView` draws the same buddy as the web for the same seed.
- **Internals:** `useMotionGate`, `useReducedMotion`, `useFinePointer` and `useMediaQuery`; new `messages` for the buddy editor, NotFound, Planet, DayGrid and the KPI caption.
- **Fix:** a `Button` rendered as a link (`asChild`) no longer shows the link underline.

## 0.7.0 — 2026-10-30

Navigation and layout: nine new components, a new `layout` group, two extensions, and a File browser recipe. Nothing breaks.

- **Navigation:**
  - **Breadcrumb**: a `nav` around an ordered list. Entries with `href` are links, the rest are buttons that call `onSelect`, and the last is the current page. `maxItems` folds the middle behind a "…" button. A compound form takes `Breadcrumb.Item` with `asChild` for router links.
  - **Pagination**: page buttons, or real links with `href`, with previous and next. Ellipses keep the slot count constant as the page moves. `siblings` and `boundaries` set the window, and `variant="compact"` reads "Page 3 of 10".
  - **Tree**: the WAI-ARIA tree view, with single selection.
    - Up and Down move through the visible items, Right opens a folder and then enters it, Left closes it and then climbs to the parent (swapped under RTL), and `*` opens every sibling.
    - Typing jumps to an item, Enter calls `onAction`.
    - `value` and `expanded` are both controllable.
    - Data (`items`) or compound (`Tree.Item`) form.
  - **TableOfContents**: links to a page's sections that follow your scrolling. The current one has `aria-current="location"`, and a marker slides along the rail. It works on the window or on any scroll container (`root`). The Slant docs pages now have an "On this page" column built on it.
- **Layout**, a new group:
  - **Accordion**: a group of Disclosures, one open at a time or several (`multiple`), with `collapsible`. Up, Down, Home and End move between headings.
  - **Separator**: horizontal or vertical, decorative or announced, with an optional label in the middle.
  - **ScrollArea**: a scrolling region whose edges fade only where content is hidden. It turns focusable when it overflows, and `label` makes it a named region.
  - **Splitter**: two panes and a `role="separator"` handle.
    - Arrows, Home and End resize the panes, and Enter collapses the first pane and restores it.
    - The handle also responds to a pointer drag, and a double click resets it.
    - The panes' arrangement mirrors under RTL.
  - **Carousel**: scroll-snap slides with previous and next buttons and slide indicators, an optional `loop`, and `perView`.
    - Slides out of view are inert.
    - The arrow keys move between slides.
    - Smooth scrolling turns off under reduced motion.
- **Extensions:**
  - **ListItem** takes `media` (leading) and `actions` (trailing) slots. The content between them truncates. Without either slot, it renders exactly as before.
  - **Table** gets selectable rows:
    - `selectable` adds a checkbox column with select-all (indeterminate when partial).
    - `selection` / `defaultSelection` / `onSelectionChange` are row keys, which survive sorting.
    - Shift-click selects a range.
    - `isRowSelectable`, `rowLabel` and `name` (for form submission) are new props.
  - **Disclosure** takes `disabled` and `toggleProps` (Accordion uses them for a locked-open item).
- **Strings:** new `messages` keys for the breadcrumb, pagination, the table of contents, the splitter, the carousel and table selection.
- **Lab:** a new "File browser" recipe, with a SwiftUI twin.
  - It combines Tree, Breadcrumb, Splitter and a selectable Table with a bulk-selection bar and a Menu on each row.
  - It covers PanelUI's SelectionMode.

## 0.6.0 — 2026-10-30

Overlays: five new components on the internals 0.4.0 laid down, with no new dependencies. Nothing breaks.

- **New components**, in a new Overlays group with a docs page each:
  - **Popover** (`Popover.Trigger`, `Popover.Content`, `Popover.Close`): a non-modal panel anchored to its trigger. It flips and slides to stay in view, takes focus when it opens, and closes on Escape, an outside press or focus leaving. Tab out of either end moves on as if the panel sat right after its trigger.
  - **Tooltip**: a description shown on hover or keyboard focus after a delay, hoverable, and hidden on Escape. It only ever describes its trigger (`aria-describedby`), never names it, and its element is always in the DOM so the description always resolves. Moving along a toolbar shows the next one at once.
  - **Dialog** (`Dialog.Title`, `Dialog.Body`, `Dialog.Footer`, `Dialog.Close`): a native `<dialog>` opened with `showModal()`, so the page behind is inert. It traps Tab, locks the page scroll, and returns focus to whatever opened it. `role="alertdialog"` ignores the backdrop, is described by its Body, and lays its answers side by side under the question. A controlled dialog stays open until `open` changes, even on Escape.
  - **Drawer**: the same modal on the `start`, `end` or `bottom` edge (bottom is a bottom sheet). `variant="floating"` floats it clear of the edge with a close button, and on touch it can be dragged or flicked away.
  - **ContextMenu**: a Menu opened at the pointer by a right-click, or below the focused element by Shift+F10 or the menu key. It takes Menu's `items` or its parts, and `asChild` puts it on your own element.
- **Menu** gains submenus (`Menu.Sub`, or an entry with `items`): ArrowRight opens one, ArrowLeft closes it (swapped under RTL), hovering opens it, and choosing anywhere closes the whole tree. Items take a `shortcut` hint and `keyshortcuts` for `aria-keyshortcuts`.
- **Layers inside layers.** A Menu, Popover, Tooltip or ContextMenu opened inside a Dialog or Drawer renders inside it, in the top layer, so it is drawn above the modal and takes clicks. One opened inside a Popover counts as part of it, so pressing it doesn't close the Popover. Escape closes only the topmost layer.
- The workspace recipe **Dialog** is rebuilt on `Dialog`, and its SwiftUI twin's specimen shows the answers side by side too.

## 0.5.0 — 2026-10-30

Forms: the controls a sign-up page, a settings screen or a filter bar needs, and a Field that wires any of them to its label, description and error. Built on 0.4's conventions; two small breaks are listed at the end.

- **Field and Label.** `<Field>` with `Field.Label`, `Field.Description` and `Field.Error` gives the control inside it an id, `aria-describedby` (the description, and the error while the field is `invalid`), `aria-invalid`, `disabled`, `required` and `readOnly`, with no ids to pass by hand. A control's own props still win. Group controls are named by the field's label. `Label` works on its own, with a required mark, a muted `hint` read with the name, and an `action` (a "Forgot password?" link) on the same line.
- **New components:**
  - **Textarea**, sized in rows, with `autosize` up to `maxRows`.
  - **Checkbox**, with an indeterminate state and a card variant, and **CheckboxGroup**, from `options` or `<Checkbox value>` children.
  - **RadioGroup** (`RadioGroup.Item`), native radios as a list or as cards with an `aside` slot. Cards can lead with a picture (`media`), PanelUI's Choice Cards, and the chosen card carries a check.
  - **InputGroup**, an input with leading and trailing addons.
  - **NumberInput**: a spinbutton with stepper buttons, arrow and page keys, limits, step snapping, formatting and a form value.
  - **SearchField**: a clear button, Escape to clear, `onSearch`, and a one-key `shortcut` that focuses it from anywhere.
  - **Rating**: a radiogroup of slanted-pixel marks, or a read-only score.
  - **ToggleButton** (`pressed`, `defaultPressed`, `onPressedChange`) and **ToggleGroup**, single or multiple, attached by default.
  - **ButtonGroup**: related buttons spaced or attached, sharing a size and variant, with `ButtonGroup.Separator` and `ButtonGroup.Text` cells, and inputs that join an attached bar.
  - **ThemeSelector**: a choice of theme from the `themes` list, each swatch painted in its own theme's tokens. The Lab's Appearance recipe now uses it.
  - **FileDrop**: a drop zone and file picker that filters by `accept`, `maxSize` and `maxFiles`, announces what it added, and feeds a FileList.
- **Extended:**
  - **Input** takes a `size` (`sm`, `md`, `lg`) and Field wiring, drops its border inside an InputGroup, and joins an attached ButtonGroup; the native size attribute is now `htmlSize`.
  - **Slider** takes a `[low, high]` value for a range with two thumbs, and an `inset` variant that writes its name and value inside the track.
  - **Chip** can be selectable (`selected`, `defaultSelected`, `onSelectedChange`) and removable (`onRemove`, with Backspace or Delete).
  - **Switch** and **CodeInput** take Field wiring.
  - **Button** takes its size and variant from a ButtonGroup or ToggleGroup around it.
- **PlanPicker** is rebuilt on RadioGroup's card variant, with the same data API.
- **Docs:** a page per new component, and a Forms group in the contents. The conventions page covers Fields and the `pressed` state.
- **Lab recipes:** "Sign-up form" and "Filter bar", each with a SwiftUI twin in TUTNKit.

**Migrating from 0.4:**
- `Input`'s native `size` attribute is `htmlSize`; `size` is now the control height.
- `PlanPicker`'s ref reaches its radiogroup `<div>`, not a `<fieldset>`, and its group role is `radiogroup`. Its cards are RadioGroup's (`.sl-radio` with `data-checked`, was `.sl-plan` with `data-chosen`).

## 0.4.0 — 2026-10-30

Foundations: every component follows one set of conventions, and the internals the coming overlays and forms need are in place. **This release breaks the API**; the migration list is at the end.

- **Conventions**, written up on a new docs page:
  - every component forwards its ref and passes `className`, `style` and other attributes to its root;
  - state props are named `value`/`defaultValue`/`onValueChange`, `checked`/`defaultChecked`/`onCheckedChange` and `open`/`defaultOpen`/`onOpenChange`, and every stateful component also works uncontrolled;
  - `tone`, `variant` and `size` mean the same thing everywhere;
  - data arrays for uniform content, compound `X.Part` components for rich content;
  - button-based controls take a form `name`.
- **The root.** `<Slant>` provides its theme, direction, density and strings to everything inside:
  - A nested root without a theme keeps its parent's instead of falling back to Sage.
  - `color-scheme` follows the theme.
  - `dir="rtl"` mirrors the layout; the stylesheet uses logical properties throughout, and arrow keys swap.
  - `density` (compact, regular, comfortable) moves every control height.
  - `messages` replaces the built-in English strings.
  - The outermost root keeps two live regions that components announce through.
- **Tokens.**
  - New scales: space, control heights per density, font sizes, durations and easing, z-index layers, shadows per theme (lighter on Paper), the focus ring, disabled opacity, large and full radii, and a `-soft` background per tone.
  - The contrast gate now also covers text on the tinted backgrounds, on the success, warning and danger fills, and the state colours and muted text on `bg`.
  - Paper's success is darker (#2b8050 → #287a4c), because at 4.4:1 on Paper's page background it failed AA wherever a badge or chip sat on `bg`.
  - TUTNKit's `TUTNTheme` gains `largeRadius`, `shadow` and `shadowOpacity`, and soft tone colours.
- **Styles.**
  - The whole stylesheet sits in `@layer slant`, so any unlayered host rule overrides it; keep host element resets in a layer declared first.
  - Rules reach only the root and Slant's own `sl-*` classes, never bare elements or content passed in.
  - One `--sl-tone` variable replaces the per-tone rules.
  - Literal durations, easing, z-index values and shadows became tokens, and the duplicate `sl-pop` keyframes are gone.
- **Components:**
  - **Button** takes a `tone` (`danger` for destructive actions), `asChild` to render a link, and `size="lg"`. `loading` now uses `aria-disabled`, so focus stays on the button.
  - **Card** takes a `ReactNode` title, `header` and `footer` slots, and an `elevation` from the shadow tokens.
  - **Tabs** gains a compound form (`Tabs.List`, `Tabs.Tab`, `Tabs.Panel`), vertical orientation and disabled tabs. Every panel stays mounted (the others `hidden`), and the indicator follows resizes.
  - **Menu**:
    - It renders in a portal positioned against its trigger, so it flips at the viewport's edge and is never clipped by a scrolling or transformed parent.
    - It closes on Escape, an outside press or focus leaving.
    - New: typeahead, Tab that moves on past the trigger, and a compound form (`Menu.Item`, `Menu.CheckboxItem`, `Menu.RadioItem`, `Menu.Group`, `Menu.Separator`).
  - **Toast**:
    - It pauses while the stack is hovered or focused, and resumes with the time it had left.
    - Pushed toasts are announced through the root's live regions.
    - The fixed Toaster takes a `placement`.
  - **Switch** and **Segmented** take a form `name`, and Switch a `size`. Segmented gains disabled options, Home and End.
  - **Slider** gives its ref and attributes to the range input, and gains `disabled` and `aria-valuetext`.
  - **CodeInput**'s value is now a string (a space marks an empty box), and it takes `name`, `invalid` and `disabled`.
  - **Calendar** gains a controllable month (`month`, `defaultMonth`, `onMonthChange`), a form `name`, and mirrored arrows and chevrons under RTL.
  - **CommandBar**'s query can be controlled (`value`, `defaultValue`, `onValueChange`), and its option ids survive any command id.
  - **Alert** and **Toast** share one dismiss button, and Alert can `announce` itself.
  - **Table** announces its sort order.
  - **Progress**, **Meter** and **FileItem** clamp their values. Meter's bar now follows `tone`.
  - **Thread** follows new messages only when the reader is already at the bottom, and is focusable so a keyboard can scroll it.

**Migrating from 0.3:**
- Renamed handlers:
  - `Switch onChange` → `onCheckedChange`.
  - `Segmented`, `Slider`, `Tabs`, `Calendar`, `PlanPicker` and `CodeInput` `onChange` → `onValueChange`.
  - `Disclosure onToggle` → `onOpenChange`.
- `CodeInput`'s `value` is a string, not an array.
- `Menu align="end"` → `placement="bottom-end"`.
- A loading Button is no longer `disabled`; test for `aria-disabled`.
- A Toast is no longer a live region of its own: a Toaster announces what it shows. Give a standalone `<Toast>` a `role` if it should be announced.
- Slider's `label` is a string, its accessible name.
- Boolean data attributes are present or absent (`data-open=""`), not `"true"`; select them by presence.
- The loader stage marks a pause with `data-paused`, not `data-running="false"`.
- `.sl-disclosure-panel` no longer styles the paragraphs you pass in; pass `Text`.
- Slant's stylesheet no longer resets host elements inside a root (`.slant button`, `.slant :focus-visible`); your own styles for them now apply.

## 0.3.0 — 2026-10-29

An icon pack, so nothing built on Slant needs an icon library.

- 76 line icons on one 24-unit grid with a round 2-unit stroke, each leaning back 9° like the slanted pixel, drawn after Lucide (ISC); `upright` draws one straight. Each is its own export named with an `Icon` suffix (`SearchIcon`, `MenuIcon`), 16px by default and decorative unless given a `label`.
- `SlantIcon` in TUTNKit gives SwiftUI the same names. Each case is a view that draws the SF Symbol carrying its meaning, leaned back by the same 9°: `SlantIcon.search`; `SlantIcon.search.upright` is the plain symbol. `.tutnSlanted()` leans any other view the same way. A test keeps the two lists in step.
- Slant's own components and the Lab's recipes, React and SwiftUI, draw from the pack instead of a private set, `lucide-react` and bare SF Symbols.

## 0.2.0 — 2026-10-29

Aftur's components join the Lab wall, redrawn as toolkit widgets.

- Six workspace recipes built on Button, Badge, Pixel and Text, each with a SwiftUI twin: workspace nav, task list, ticket panel, review checks, appearance picker, and dialog.
- A small widget layer under them: a fixed control scale (32px, 40px when comfortable), a selection pill, an accent edge under the focused field, joined toggles, and a segmented control of native radios. Colour and radius still come from the four themes.
- A status mark (a slanted pixel filled by progress) and a status menu that offers each status's next moves, shared by the task list and the ticket.

## 0.1.0 — 2026-10-29

First cut of Slant as a package.

- 45 components in React: primitives (Button, Badge, Pixel, Card, Input, Stack, Row, Text, List, Kbd, VisuallyHidden, TypingDots), controls (Switch, Segmented, Slider, CodeInput, Chip, Alert, Progress, Disclosure, CommandBar), navigation (Tabs, Menu, Toast, Stepper), data (StatCard, BarChart, Timeline, FileList, Meter, PlanPicker, Table, Calendar), people (Avatar) and chat (Thread, Message).
- Nine CSS 3D loaders drawn from the slanted pixel, each with a `Canvas` twin in TUTNKit.
- Four themes (Sage, Moon, Ember, Paper) generated from one token file for both platforms, with a contrast gate.
- 22 recipes on the Lab wall, each with a page of its own: usage, keyboard and accessibility notes, and both sources.
- Docs for every component, the tokens, theming, the loaders and the SwiftUI twin.
