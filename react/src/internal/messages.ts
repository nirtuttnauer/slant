import type { BuddyAccent, BuddyAccessory, BuddyColorId, BuddyFace } from '../people/buddy'

// Every string Slant writes itself, in English. Pass `messages` to a <Slant>
// root to replace any of them; nested roots merge theirs over the parent's.
// Strings a caller already passes as props (a `label`, `dismissLabel`) win
// over these.
export type SlantMessages = {
  dismiss: string
  // Toaster's dismiss buttons, which name the toast they close.
  dismissNamed: (title: string) => string
  notifications: string
  progress: string
  loading: string
  previousMonth: string
  nextMonth: string
  verificationCode: string
  digit: (index: number) => string
  searchCommands: string
  searchCommandsPlaceholder: string
  commands: string
  commandHint: string
  noCommands: (query: string) => string
  you: string
  assistant: string
  youTyping: string
  assistantTyping: string
  more: (count: number) => string
  // Avatar: the name and presence read to screen readers.
  presence: (name: string, status: 'online' | 'away' | 'offline') => string
  // AvatarStack's open list: the status word shown, muted, after each name.
  presenceStatus: (status: 'online' | 'away' | 'offline') => string
  // FileItem's status line while uploading; `value` is a whole number, 0–100.
  percent: (value: number) => string
  uploaded: string
  uploadFailed: string
  upload: (name: string) => string
  retry: string
  stepComplete: string
  stepCurrent: string
  stepUpcoming: string
  sortAscending: string
  sortDescending: string
  // NumberInput's stepper buttons.
  increment: string
  decrement: string
  // SearchField: its default accessible name, and the clear button.
  search: string
  clearSearch: string
  // Rating: each mark's name, and a read-only rating's.
  ratingValue: (value: number, max: number) => string
  rated: (value: number, max: number) => string
  // Chip's remove button, read before the chip's own text.
  remove: string
  // Slider with two thumbs: the names of the lower and upper thumbs.
  rangeMin: (label: string) => string
  rangeMax: (label: string) => string
  // ThemeSelector's default accessible name.
  theme: string
  // FileDrop: the prompt, and what it announces.
  chooseFiles: string
  dropFiles: string
  dropHere: string
  filesAdded: (count: number) => string
  filesRejected: (count: number) => string
  // Breadcrumb: the nav's name, and the button that reveals collapsed crumbs.
  breadcrumb: string
  showMoreCrumbs: (count: number) => string
  // Pagination; `page` and `count` are 1-based page numbers.
  pagination: string
  previousPage: string
  nextPage: string
  pageNumber: (page: number) => string
  pageOf: (page: number, count: number) => string
  // TableOfContents: the nav's name.
  onThisPage: string
  // Splitter: the handle's name.
  resizePanes: string
  // Carousel; `slide` is 1-based. The roles are its aria-roledescription values.
  carousel: string
  carouselRole: string
  slideRole: string
  previousSlide: string
  nextSlide: string
  slideOf: (slide: number, count: number) => string
  goToSlide: (slide: number) => string
  // Table's selection column.
  selectAllRows: string
  selectRow: (name: string) => string
  selectedCount: (count: number) => string
  // NotFound's default heading and way out.
  notFound: string
  goHome: string
  // Planet: the globe's name and the hint for turning it.
  globe: string
  globeHint: string
  // StatCard's caption under progress to a target: `percent` is a whole number.
  ofTarget: (percent: number, target: string) => string
  // DayGrid's text summary of the period.
  dayGridSummary: (total: string, activeDays: number, days: number) => string
  // PixelBuddy and AvatarEditor.
  buddy: string
  buddyColor: string
  buddyCustomColor: string
  buddyHex: string
  buddyExpression: string
  buddyAccent: string
  buddyAccessory: string
  buddyRandomize: string
  buddyColors: Record<BuddyColorId, string>
  buddyFaces: Record<BuddyFace, string>
  buddyAccents: Record<BuddyAccent, string>
  buddyAccessories: Record<BuddyAccessory, string>
  // The charts: the plot's role description, its text summary, the data
  // table's caption, and what a missing value or an empty chart reads as.
  chart: string
  chartEmpty: string
  chartNoValue: string
  funnelChange: (percent: number, previous: string) => string
  funnelLargestDrop: string
  goalWorkDone: string
  goalTimeElapsed: string
  permissionResource: string
  permissionAllowed: string
  permissionDenied: string
  clearFilters: string
  issueSubtasks: string
  receiptTotal: string
  // Terminal: its default title, the scroll area's name, and the copy button's
  // text, accessible name and result.
  terminal: string
  terminalCode: (title: string) => string
  terminalCopy: string
  terminalCopying: string
  terminalCopied: string
  terminalCopyCode: string
  terminalCopyingCode: string
  terminalCopiedCode: string
  terminalCopyDone: string
  terminalCopyFailed: string
  chartPoints: (count: number, first: string, last: string) => string
  // One series' extremes; `series` is left out when the chart has only one.
  chartHighLow: (series: string | undefined, high: string, highAt: string, low: string, lowAt: string) => string
  chartTable: (label: string) => string
  chartCategory: string
  // The data table's first column on a chart of days: Heatmap.
  chartDate: string
  chartTotal: (value: string) => string
  // A share of the whole, `value` a whole number 0–100: PieChart.
  chartShare: (value: number) => string
  // The slice that collects the rest: PieChart.
  other: string
  // Heatmap's colour key, from the lowest level to the highest.
  fewer: string
  most: string
  // HoldButton: the hint read with the button, and what it announces when held through.
  holdToConfirm: string
  confirmed: string
  // Countdown: the time left, read by screen readers, and the announcement at zero.
  timeLeft: (days: number, hours: number, minutes: number, seconds: number) => string
  timeUp: string
  // XYPad: the axes' default names, and the pad's role description.
  xAxis: string
  yAxis: string
  xyPad: string
  // Flow: the zoom controls, the role descriptions, and the text outline.
  zoomIn: string
  zoomOut: string
  fitView: string
  zoomLevel: (percent: number) => string
  canvas: string
  node: string
  flowHint: string
  flowSummary: (nodes: number, links: number) => string
  flowLinksTo: (names: string) => string
  flowLinkedFrom: (names: string) => string
  flowNoLinks: string
  nodeMoved: (name: string, x: number, y: number) => string
  // Toolbar: the default name of its group of tools.
  tools: string
  // Inspector: the default name of its rail.
  inspector: string
  // Tracks: the playhead, its value text, and each clip's name.
  tracks: string
  playhead: string
  timeOf: (time: string, total: string) => string
  clipSpan: (name: string, start: string, end: string) => string
  // LaneBoard: the card's role description, the instructions, and what a move says.
  movableCard: string
  laneBoardHint: string
  laneEmpty: string
  cardCount: (count: number) => string
  cardPickedUp: (card: string, lane: string, position: number, total: number) => string
  cardMoved: (card: string, lane: string, position: number, total: number) => string
  cardDropped: (card: string, lane: string, position: number, total: number) => string
  cardMoveCancelled: (card: string, lane: string, position: number, total: number) => string
  // CommandDock: the button, the field, and the state of the answer.
  ask: string
  askPlaceholder: string
  answering: string
  answerDone: (count: number) => string
  noAnswer: string
  stop: string
  // Workbench: the names of its regions, and of the handles that resize them.
  canvasRegion: string
  inspectorRegion: string
  tracksRegion: string
  resizeInspector: string
  resizeTracks: string
  // Select: shown on the trigger while nothing is chosen.
  selectPlaceholder: string
  // Combobox and TagInput suggestions: the list's states, the count read out
  // as the list filters, and the button that opens the list.
  noResults: (query: string) => string
  loadingResults: string
  results: (count: number) => string
  showOptions: string
  // TagInput: each tag's remove button, and what adding or removing announces.
  removeTag: (tag: string) => string
  tagAdded: (tag: string) => string
  tagRemoved: (tag: string) => string
  // DatePicker: the calendar button, and the hint and error for typed dates;
  // `example` is today written in the expected format.
  chooseDate: string
  dateFormat: (example: string) => string
  invalidDate: (example: string) => string
  // TimeField: the group's default name, its segments, and a blank segment.
  time: string
  hour: string
  minute: string
  dayPeriod: string
  blank: string
  // ImageViewer: the gallery, the stepping buttons, fit, and the position;
  // its zoom buttons share Flow's zoomIn and zoomOut.
  images: string
  previousImage: string
  nextImage: string
  resetZoom: string
  imagePosition: (index: number, total: number) => string
  close: string
  // PromptInput: the field's default name and placeholder, its send and stop
  // buttons, the attach button, and the model picker's default name.
  promptLabel: string
  promptPlaceholder: string
  send: string
  stopGenerating: string
  attachFiles: string
  model: string
  // FileItem's remove button, which names the file it removes.
  removeFile: (name: string) => string
  // CodeBlock and Message: the copy buttons, and what they announce.
  copy: string
  copyCode: string
  copied: string
  // Reasoning: the title while the model thinks, and once it is done (`seconds`
  // left out when the duration is unknown).
  thinking: string
  thoughtFor: (seconds?: number) => string
  // Sources: the folded title, with the number of sources, and the hidden note
  // on a link that opens in a new tab.
  sourcesCount: (count: number) => string
  sourcesNewTab: string
  // AgentPlan: how far the plan has got. AgentTask: each status, and its output's toggle.
  planProgress: (done: number, total: number) => string
  taskStatus: (status: 'pending' | 'running' | 'done' | 'failed') => string
  taskOutput: string
  // Thread: the button that appears when the reader has scrolled up.
  jumpToLatest: string
  // Message: the actions under an answer.
  messageActions: string
  goodResponse: string
  badResponse: string
  // Compare: the two sides, the seam's default name, and its value text.
  before: string
  after: string
  compare: string
  compareValue: (before: number, after: number) => string
  // Compare's value text when either side has its own caption (beforeLabel, afterLabel).
  compareValueNamed: (before: number, after: number, beforeLabel: string, afterLabel: string) => string
  // useClipboard: when the clipboard refuses, with and without the text selected for the reader.
  copyFailed: string
  copySelected: string
  // useReorder: after a move by key or drag, and after Escape puts a dragged item back.
  movedTo: (name: string, position: number, total: number) => string
  moveCancelled: (name: string) => string
  // SecretInput: the reveal toggle (pressed while the value shows).
  showValue: string
  // SplitButton: the menu half's default name.
  moreActions: string
  // AgentApproval: the waiting strip, the three answers, how a decision reads
  // once made, the keys hint, and the name of the request's detail region.
  approvalWaiting: string
  approvalReject: string
  approvalAllowOnce: string
  approvalAllowAlways: string
  approvalDecided: (decision: 'reject' | 'once' | 'always') => string
  approvalKeys: string
  approvalDetail: string
  // AgentQuestions: the default title, a question's position, the badge, the
  // Other choice and its field, the errors, the buttons, and the sent summary.
  questions: string
  questionNumber: (index: number, total: number) => string
  questionRecommended: string
  questionOther: string
  questionOtherPlaceholder: string
  questionRequired: string
  questionOtherRequired: string
  questionsIncomplete: (count: number) => string
  submitAnswers: string
  skipQuestions: string
  answersSent: string
  questionNoAnswer: string
  // SpanTimeline: a span's times and place in the tree as announced, the
  // summary, the zoom, and the data table's headers.
  spanRange: (start: string, end: string, duration: string) => string
  spanTree: (level: number, children: number, expanded: boolean) => string
  spanSummary: (count: number, start: string, end: string) => string
  spanLongest: (label: string, duration: string) => string
  spanZoomed: (start: string, end: string) => string
  spanShowAll: string
  spanName: string
  spanStart: string
  spanEnd: string
  spanDuration: string
  // SegmentBar: the total, and the part of a larger whole that is left.
  segmentTotal: string
  segmentRemaining: string
  // ScatterChart, and LineChart's numeric x-axis: an x and y pair as read, the
  // default axis names, the summary's ranges, and the data table's headers.
  chartXY: (xLabel: string, x: string, yLabel: string, y: string) => string
  chartXName: string
  chartYName: string
  chartPointCount: (count: number) => string
  chartAxisRange: (axis: string, low: string, high: string) => string
  chartSeriesName: string
  chartPointName: string
  // A legend whose buttons show and hide series: its group's name.
  chartToggleSeries: string
  // BarChart's whiskers: an interval, read after the value.
  chartInterval: (low: string, high: string) => string
  // Meter: an estimated value, and the thresholds read in its description.
  estimatedValue: (value: string) => string
  meterThresholds: (values: string[]) => string
  // Carousel's autoplay button, which names what pressing it does.
  startRotation: string
  stopRotation: string
  // Avatar's placeholder for nobody.
  unassigned: string
  // AgentTask's subtasks toggle.
  taskSubtasks: (done: number, total: number) => string
  // PromptInput's chips: what picking one, and deleting one, announces.
  chipAdded: (label: string) => string
  chipRemoved: (label: string) => string
  // SegmentBar's total against a larger whole: "310 of 500 USD".
  segmentOf: (value: string, total: string) => string
  // MarkdownEditor: the toolbar's name and its tools, and the Write/Preview toggle.
  markdownToolbar: string
  markdownBold: string
  markdownItalic: string
  markdownLink: string
  markdownCode: string
  markdownBulletList: string
  markdownNumberedList: string
  markdownQuote: string
  markdownImage: string
  markdownMode: string
  markdownWrite: string
  markdownPreview: string
  markdownNothingToPreview: string
  // DiffView and FieldDiff: what happened to a line or a field, the totals, folded runs, and moving between changes.
  diffAdded: string
  diffRemoved: string
  diffChanged: string
  diffUnchanged: string
  diffStats: (added: number, removed: number) => string
  diffShowLines: (count: number) => string
  diffHiddenLines: (count: number) => string
  diffPreviousChange: string
  diffNextChange: string
  diffChangeOf: (index: number, total: number) => string
  diffLayout: string
  diffUnified: string
  diffSplit: string
  diffNoChanges: string
  diffField: string
  diffChange: string
  diffHideUnchanged: string
  diffHiddenFields: (count: number) => string
  // DescriptionList: a missing value, and a copy button named after its term.
  noValue: string
  copyTerm: (term: string) => string
  // JsonTree: the row actions, the size of a folded array or object, and paging a long array.
  jsonCopyValue: string
  jsonCopyPath: string
  jsonCopyJson: string
  jsonRowActions: string
  jsonItems: (count: number) => string
  jsonKeys: (count: number) => string
  jsonShowMore: (count: number, remaining: number) => string
  // Terminal: the exit-code pill's name, and the fold between the head and the tail.
  terminalExitCode: (code: number) => string
  terminalShowLines: (count: number) => string
  terminalFoldLines: string
  // CodeBlock: the wrap toggle in the bar.
  codeWrap: string
  // CopyButton: its description where the page has no clipboard (an insecure
  // origin), without a fallback and with one, whose text a press selects.
  copyUnavailable: string
  copyUnavailableSelect: string
  // Countdown counting up: the time elapsed, read by screen readers ("2 minutes, 5 seconds").
  timeElapsed: (days: number, hours: number, minutes: number, seconds: number) => string
  // Repeater: a row's default name, the add, remove and move buttons, what
  // add and remove announce, the empty line, and the limits.
  itemName: (position: number) => string
  addItem: string
  removeItem: (name: string) => string
  moveItemUp: (name: string) => string
  moveItemDown: (name: string) => string
  itemAdded: (name: string) => string
  itemRemoved: (name: string) => string
  noItems: string
  maxItems: (max: number) => string
  minItems: (min: number) => string
  // KeyValueEditor: the column names, the type names, a cell's name, and its errors.
  key: string
  value: string
  valueType: string
  valueTypeName: (type: 'text' | 'number' | 'boolean' | 'json') => string
  keyValueCell: (column: string, position: number) => string
  duplicateKey: (key: string) => string
  keyRequired: string
  invalidJson: string
  invalidNumber: string
  // ErrorSummary: its default title.
  errorSummaryTitle: (count: number) => string
  // SaveStatus: each state's line.
  saveState: (state: 'saved' | 'saving' | 'unsaved' | 'offline' | 'conflict' | 'error') => string
  // Checklist: a check's status, the summary line, and the labels of a check's parts.
  checkStatus: (status: 'pass' | 'fail' | 'warn' | 'pending' | 'skipped') => string
  checklistSummary: (counts: { pass: number; fail: number; warn: number; pending: number; skipped: number }) => string
  nextStep: string
  evidence: string
  // ShortcutRecorder: the empty value, the prompt while recording, the clear
  // button, what a recording announces, and why a combination is refused.
  noShortcut: string
  pressShortcut: string
  clearShortcut: string
  shortcutSet: (keys: string) => string
  shortcutCleared: string
  shortcutReserved: (keys: string) => string
  shortcutConflict: (keys: string, usedBy?: string) => string
  shortcutNeedsModifier: (keys: string) => string
  // DateTimePicker: the date part's name, the time-zone line, and the out-of-range error.
  date: string
  timeZone: (zone: string) => string
  dateTimeOutOfRange: string
  // Stepper: the two states a step's own status adds.
  stepFailed: string
  stepSkipped: string
  // Sidebar: its default name, and the button that opens it as a drawer on small screens.
  navigation: string
  openNavigation: string
  // DocumentTabs: a tab's close action, the add button, the overflow menu, a tab with unsaved changes, and the announcement after a close.
  closeTab: (name: string) => string
  newTab: string
  openTabs: string
  unsavedChanges: string
  tabClosed: (name: string) => string
  // KeyHints and ShortcutSheet: the default names, the sheet's search, its empty result, and the group for shortcuts without one.
  keyboardShortcuts: string
  searchShortcuts: string
  noShortcuts: (query: string) => string
  generalShortcuts: string
  // Tree: a parent whose children failed to load (its row offers retry).
  loadFailed: string
  // Table: an expandable row's toggle, named after the row, and a group band's row count.
  rowDetails: (name: string) => string
  groupRows: (count: number) => string
  // FilterBar: the saved-view picker, the badge while the conditions differ from the view, and its two actions.
  savedView: string
  viewModified: string
  resetView: string
  updateView: string
}

export const defaultMessages: SlantMessages = {
  dismiss: 'Dismiss',
  dismissNamed: title => `Dismiss: ${title}`,
  notifications: 'Notifications',
  progress: 'Progress',
  loading: 'Loading',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  verificationCode: 'Verification code',
  digit: index => `Digit ${index + 1}`,
  searchCommands: 'Search commands',
  searchCommandsPlaceholder: 'Search commands…',
  commands: 'Commands',
  commandHint: '↑ ↓ to move · Enter to run',
  noCommands: query => `No commands match “${query}”`,
  you: 'You: ',
  assistant: 'Assistant: ',
  youTyping: 'You are typing',
  assistantTyping: 'Assistant is typing',
  more: count => `${count} more`,
  presence: (name, status) => `${name}, ${status}`,
  presenceStatus: status => status,
  percent: value => `${value}%`,
  uploaded: 'Uploaded',
  uploadFailed: 'Upload failed',
  upload: name => `${name} upload`,
  retry: 'Retry',
  stepComplete: 'complete',
  stepCurrent: 'current',
  stepUpcoming: 'upcoming',
  sortAscending: 'sorted ascending',
  sortDescending: 'sorted descending',
  increment: 'Increase',
  decrement: 'Decrease',
  search: 'Search',
  clearSearch: 'Clear search',
  ratingValue: (value, max) => `${value} of ${max}`,
  rated: (value, max) => `Rated ${value} of ${max}`,
  remove: 'Remove',
  rangeMin: label => `${label}, minimum`,
  rangeMax: label => `${label}, maximum`,
  theme: 'Theme',
  chooseFiles: 'Choose files',
  dropFiles: 'or drop them here',
  dropHere: 'Drop to add',
  filesAdded: count => count === 1 ? '1 file added' : `${count} files added`,
  filesRejected: count => count === 1 ? '1 file not added' : `${count} files not added`,
  breadcrumb: 'Breadcrumb',
  showMoreCrumbs: count => `Show ${count} more`,
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pageNumber: page => `Page ${page}`,
  pageOf: (page, count) => `Page ${page} of ${count}`,
  onThisPage: 'On this page',
  resizePanes: 'Resize panes',
  carousel: 'Carousel',
  carouselRole: 'carousel',
  slideRole: 'slide',
  previousSlide: 'Previous slide',
  nextSlide: 'Next slide',
  slideOf: (slide, count) => `${slide} of ${count}`,
  goToSlide: slide => `Slide ${slide}`,
  selectAllRows: 'Select all rows',
  selectRow: name => `Select ${name}`,
  selectedCount: count => `${count} selected`,
  notFound: 'Page not found',
  goHome: 'Go home',
  globe: 'Globe',
  globeHint: 'Drag, or use the arrow keys, to turn the globe.',
  ofTarget: (percent, target) => `${percent}% of ${target}`,
  dayGridSummary: (total, activeDays, days) => `${total} in total, on ${activeDays} of ${days} days.`,
  buddy: 'Avatar',
  buddyColor: 'Colour',
  buddyCustomColor: 'Custom colour',
  buddyHex: 'Hex colour',
  buddyExpression: 'Expression',
  buddyAccent: 'Accent',
  buddyAccessory: 'Accessory',
  buddyRandomize: 'Randomize',
  buddyColors: { pink: 'Pink', sage: 'Sage', teal: 'Teal', green: 'Green', orange: 'Orange', blue: 'Blue', yellow: 'Yellow', lilac: 'Lilac', raspberry: 'Raspberry', night: 'Night' },
  buddyFaces: { idle: 'Calm', happy: 'Happy', sleepy: 'Sleepy', glance: 'Glance', wink: 'Wink', dots: 'Dots', pixel: 'Pixel', surprised: 'Surprised' },
  buddyAccents: { none: 'None', blush: 'Blush', shine: 'Shine', freckles: 'Freckles', shade: 'Shade' },
  buddyAccessories: { none: 'None', glasses: 'Glasses', headphones: 'Headphones', cap: 'Cap', beanie: 'Beanie' },
  chart: 'chart',
  chartEmpty: 'No data.',
  chartNoValue: 'no value',
  funnelChange: (percent, previous) => percent === 0 ? `No change from ${previous}` : `${Math.abs(percent)}% ${percent < 0 ? 'fewer' : 'more'} than ${previous}`,
  funnelLargestDrop: 'Largest drop',
  goalWorkDone: 'Work done',
  goalTimeElapsed: 'Time elapsed',
  permissionResource: 'Resource',
  permissionAllowed: 'Allowed',
  permissionDenied: 'Not allowed',
  clearFilters: 'Clear all',
  issueSubtasks: 'Subtasks',
  receiptTotal: 'Total',
  terminal: 'Terminal',
  terminalCode: title => `${title} code`,
  terminalCopy: 'Copy',
  terminalCopying: 'Copying',
  terminalCopied: 'Copied',
  terminalCopyCode: 'Copy code',
  terminalCopyingCode: 'Copying code',
  terminalCopiedCode: 'Copied code',
  terminalCopyDone: 'Copied to clipboard.',
  terminalCopyFailed: 'Could not copy. Select the code and copy it manually.',
  chartPoints: (count, first, last) => count === 1 ? `1 point, ${first}.` : `${count} points, ${first} to ${last}.`,
  chartHighLow: (series, high, highAt, low, lowAt) =>
    `${series ? `${series}: highest` : 'Highest'} ${high} at ${highAt}, lowest ${low} at ${lowAt}.`,
  chartTable: label => `${label}: data`,
  chartCategory: 'Category',
  chartDate: 'Date',
  chartTotal: value => `Total ${value}`,
  chartShare: value => `${value}%`,
  other: 'Other',
  fewer: 'Less',
  most: 'More',
  holdToConfirm: 'Press and hold to confirm',
  confirmed: 'Confirmed',
  timeLeft: (days, hours, minutes, seconds) => {
    const parts = [[days, 'day'], [hours, 'hour'], [minutes, 'minute'], [seconds, 'second']] as const
    const said = parts.filter(([count], index) => count > 0 || index === 3 && days + hours + minutes === 0)
      .map(([count, unit]) => `${count} ${unit}${count === 1 ? '' : 's'}`)
    return `${said.join(', ')} left`
  },
  timeUp: 'Time is up',
  xAxis: 'X',
  yAxis: 'Y',
  xyPad: '2D slider',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fitView: 'Fit to view',
  zoomLevel: percent => `${percent}%`,
  canvas: 'canvas',
  node: 'node',
  flowHint: 'Arrow keys move the focused node, or pan the canvas. Plus and minus zoom.',
  flowSummary: (nodes, links) => `${nodes} ${nodes === 1 ? 'node' : 'nodes'}, ${links} ${links === 1 ? 'link' : 'links'}`,
  flowLinksTo: names => `links to ${names}`,
  flowLinkedFrom: names => `linked from ${names}`,
  flowNoLinks: 'no links',
  nodeMoved: (name, x, y) => `${name} moved to ${x}, ${y}`,
  tools: 'Tools',
  inspector: 'Inspector',
  tracks: 'Tracks',
  playhead: 'Playhead',
  timeOf: (time, total) => `${time} of ${total}`,
  clipSpan: (name, start, end) => `${name}, ${start} to ${end}`,
  movableCard: 'movable card',
  laneBoardHint: 'Press Space to pick the card up, the arrow keys to move it, Space to drop it, and Escape to put it back.',
  laneEmpty: 'No cards',
  cardCount: count => `${count} ${count === 1 ? 'card' : 'cards'}`,
  cardPickedUp: (card, lane, position, total) => `Picked up ${card}. ${lane}, position ${position} of ${total}.`,
  cardMoved: (card, lane, position, total) => `${card}: ${lane}, position ${position} of ${total}.`,
  cardDropped: (card, lane, position, total) => `Dropped ${card} in ${lane}, position ${position} of ${total}.`,
  cardMoveCancelled: (card, lane, position, total) => `Move cancelled. ${card} is back in ${lane}, position ${position} of ${total}.`,
  ask: 'Ask',
  askPlaceholder: 'Ask or run a command…',
  answering: 'Answering…',
  answerDone: count => count === 0 ? 'No results' : `${count} ${count === 1 ? 'result' : 'results'}`,
  noAnswer: 'No results',
  stop: 'Stop',
  canvasRegion: 'Canvas',
  inspectorRegion: 'Inspector',
  tracksRegion: 'Tracks',
  resizeInspector: 'Resize the inspector',
  resizeTracks: 'Resize the tracks',
  selectPlaceholder: 'Choose…',
  noResults: query => query ? `No results for “${query}”` : 'No options',
  loadingResults: 'Loading…',
  results: count => count === 1 ? '1 result' : `${count} results`,
  showOptions: 'Show options',
  removeTag: tag => `Remove ${tag}`,
  tagAdded: tag => `${tag} added`,
  tagRemoved: tag => `${tag} removed`,
  chooseDate: 'Choose date',
  dateFormat: example => `Format: ${example}`,
  invalidDate: example => `Enter a date like ${example}`,
  time: 'Time',
  hour: 'Hour',
  minute: 'Minute',
  dayPeriod: 'AM/PM',
  blank: 'Empty',
  images: 'Images',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  resetZoom: 'Fit to screen',
  imagePosition: (index, total) => `${index + 1} of ${total}`,
  close: 'Close',
  promptLabel: 'Message',
  promptPlaceholder: 'Ask anything…',
  send: 'Send',
  stopGenerating: 'Stop',
  attachFiles: 'Attach files',
  model: 'Model',
  removeFile: name => `Remove ${name}`,
  copy: 'Copy',
  copyCode: 'Copy code',
  copied: 'Copied',
  thinking: 'Thinking…',
  thoughtFor: seconds => seconds === undefined ? 'Thought' : `Thought for ${seconds} second${seconds === 1 ? '' : 's'}`,
  sourcesCount: count => `${count} source${count === 1 ? '' : 's'}`,
  sourcesNewTab: '(opens in a new tab)',
  planProgress: (done, total) => `${done} of ${total} done`,
  taskStatus: status => ({ pending: 'Pending', running: 'Running', done: 'Done', failed: 'Failed' })[status],
  taskOutput: 'Output',
  jumpToLatest: 'Jump to latest',
  messageActions: 'Message actions',
  goodResponse: 'Good response',
  badResponse: 'Bad response',
  before: 'Before',
  after: 'After',
  compare: 'Before and after',
  compareValue: (before, after) => `${before}% before, ${after}% after`,
  compareValueNamed: (before, after, beforeLabel, afterLabel) => `${before}% ${beforeLabel}, ${after}% ${afterLabel}`,
  copyFailed: 'Couldn’t copy to the clipboard',
  copySelected: 'Couldn’t copy to the clipboard. The text is selected, so you can copy it yourself.',
  movedTo: (name, position, total) => `${name ? `${name}, moved` : 'Moved'} to ${position} of ${total}`,
  moveCancelled: name => `${name ? `${name} is back` : 'Back'} where it started`,
  showValue: 'Show value',
  moreActions: 'More actions',
  approvalWaiting: 'Waiting for your approval',
  approvalReject: 'Reject',
  approvalAllowOnce: 'Allow once',
  approvalAllowAlways: 'Allow always',
  approvalDecided: decision => ({ reject: 'Rejected', once: 'Allowed once', always: 'Allowed always' })[decision],
  approvalKeys: 'Enter allows once, Escape rejects',
  approvalDetail: 'Request details',
  questions: 'Questions',
  questionNumber: (index, total) => `Question ${index} of ${total}`,
  questionRecommended: 'Recommended',
  questionOther: 'Other',
  questionOtherPlaceholder: 'Type your answer',
  questionRequired: 'Choose an answer.',
  questionOtherRequired: 'Type your answer, or choose another option.',
  questionsIncomplete: count => count === 1 ? '1 question needs an answer' : `${count} questions need an answer`,
  submitAnswers: 'Send answers',
  skipQuestions: 'Skip',
  answersSent: 'Answers sent',
  questionNoAnswer: 'No answer',
  spanRange: (start, end, duration) => `${start} to ${end}, ${duration}`,
  spanTree: (level, children, expanded) => children > 0
    ? `level ${level}, ${children} inside, ${expanded ? 'expanded' : 'collapsed'}`
    : `level ${level}`,
  spanSummary: (count, start, end) => count === 1 ? `1 span, ${start} to ${end}.` : `${count} spans, ${start} to ${end}.`,
  spanLongest: (label, duration) => `Longest: ${label}, ${duration}.`,
  spanZoomed: (start, end) => `Showing ${start} to ${end}`,
  spanShowAll: 'Show all',
  spanName: 'Span',
  spanStart: 'Start',
  spanEnd: 'End',
  spanDuration: 'Duration',
  segmentTotal: 'Total',
  segmentRemaining: 'Remaining',
  chartXY: (xLabel, x, yLabel, y) => `${xLabel} ${x}, ${yLabel} ${y}`,
  chartXName: 'x',
  chartYName: 'y',
  chartPointCount: count => count === 1 ? '1 point.' : `${count} points.`,
  chartAxisRange: (axis, low, high) => `${axis} from ${low} to ${high}.`,
  chartSeriesName: 'Series',
  chartPointName: 'Point',
  chartToggleSeries: 'Show series',
  chartInterval: (low, high) => `${low} to ${high}`,
  estimatedValue: value => `${value}, estimated`,
  meterThresholds: values => values.length === 1
    ? `Threshold at ${values[0]}`
    : `Thresholds at ${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`,
  startRotation: 'Start automatic slide show',
  stopRotation: 'Stop automatic slide show',
  unassigned: 'Unassigned',
  taskSubtasks: (done, total) => `Subtasks, ${done} of ${total} done`,
  chipAdded: label => `${label} added`,
  chipRemoved: label => `${label} removed`,
  segmentOf: (value, total) => `${value} of ${total}`,
  markdownToolbar: 'Formatting',
  markdownBold: 'Bold',
  markdownItalic: 'Italic',
  markdownLink: 'Link',
  markdownCode: 'Code',
  markdownBulletList: 'Bulleted list',
  markdownNumberedList: 'Numbered list',
  markdownQuote: 'Quote',
  markdownImage: 'Image',
  markdownMode: 'Editor mode',
  markdownWrite: 'Write',
  markdownPreview: 'Preview',
  markdownNothingToPreview: 'Nothing to preview',
  diffAdded: 'Added',
  diffRemoved: 'Removed',
  diffChanged: 'Changed',
  diffUnchanged: 'Unchanged',
  diffStats: (added, removed) => `${added} line${added === 1 ? '' : 's'} added, ${removed} removed`,
  diffShowLines: count => `Show ${count} unchanged line${count === 1 ? '' : 's'}`,
  diffHiddenLines: count => `${count} unchanged line${count === 1 ? '' : 's'}`,
  diffPreviousChange: 'Previous change',
  diffNextChange: 'Next change',
  diffChangeOf: (index, total) => `Change ${index} of ${total}`,
  diffLayout: 'Diff layout',
  diffUnified: 'Unified',
  diffSplit: 'Split',
  diffNoChanges: 'No changes',
  diffField: 'Field',
  diffChange: 'Change',
  diffHideUnchanged: 'Hide unchanged',
  diffHiddenFields: count => `${count} unchanged field${count === 1 ? '' : 's'} hidden`,
  noValue: 'Not set',
  copyTerm: term => `Copy ${term}`,
  jsonCopyValue: 'Copy value',
  jsonCopyPath: 'Copy path',
  jsonCopyJson: 'Copy JSON',
  jsonRowActions: 'Row actions',
  jsonItems: count => `${count} item${count === 1 ? '' : 's'}`,
  jsonKeys: count => `${count} key${count === 1 ? '' : 's'}`,
  jsonShowMore: (count, remaining) => `Show ${count} more of ${remaining}`,
  terminalExitCode: code => `Exit code ${code}`,
  terminalShowLines: count => `Show ${count} hidden line${count === 1 ? '' : 's'}`,
  terminalFoldLines: 'Fold the output',
  codeWrap: 'Wrap lines',
  copyUnavailable: 'Copying isn’t available here',
  copyUnavailableSelect: 'Copying isn’t available here. Press to select the text and copy it yourself.',
  timeElapsed: (days, hours, minutes, seconds) => ([[days, 'day'], [hours, 'hour'], [minutes, 'minute'], [seconds, 'second']] as const)
    .filter(([count], index) => count > 0 || index === 3 && days + hours + minutes === 0)
    .map(([count, unit]) => `${count} ${unit}${count === 1 ? '' : 's'}`).join(', '),
  itemName: position => `Item ${position}`,
  addItem: 'Add',
  removeItem: name => `Remove ${name}`,
  moveItemUp: name => `Move ${name} up`,
  moveItemDown: name => `Move ${name} down`,
  itemAdded: name => `${name} added`,
  itemRemoved: name => `${name} removed`,
  noItems: 'Nothing here yet.',
  maxItems: max => `At most ${max}`,
  minItems: min => `At least ${min}`,
  key: 'Key',
  value: 'Value',
  valueType: 'Type',
  valueTypeName: type => ({ text: 'Text', number: 'Number', boolean: 'Yes or no', json: 'JSON' })[type],
  keyValueCell: (column, position) => `${column} ${position}`,
  duplicateKey: key => `“${key}” is used more than once`,
  keyRequired: 'Enter a key',
  invalidJson: 'This isn’t valid JSON',
  invalidNumber: 'This isn’t a number',
  errorSummaryTitle: count => count === 1 ? 'There is a problem' : `There are ${count} problems`,
  saveState: state => ({ saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved changes', offline: 'Offline', conflict: 'Changed elsewhere', error: 'Couldn’t save' })[state],
  checkStatus: status => ({ pass: 'Passed', fail: 'Failed', warn: 'Warning', pending: 'Pending', skipped: 'Skipped' })[status],
  checklistSummary: counts => [
    counts.pass && `${counts.pass} passed`, counts.fail && `${counts.fail} failed`, counts.warn && `${counts.warn} ${counts.warn === 1 ? 'warning' : 'warnings'}`,
    counts.pending && `${counts.pending} pending`, counts.skipped && `${counts.skipped} skipped`,
  ].filter(Boolean).join(', ') || 'No checks',
  nextStep: 'Next step',
  evidence: 'Evidence',
  noShortcut: 'None',
  pressShortcut: 'Press a shortcut…',
  clearShortcut: 'Clear shortcut',
  shortcutSet: keys => `Shortcut set to ${keys}`,
  shortcutCleared: 'Shortcut cleared',
  shortcutReserved: keys => `${keys} is kept by the browser or the system`,
  shortcutConflict: (keys, usedBy) => usedBy ? `${keys} is already used by ${usedBy}` : `${keys} is already in use`,
  shortcutNeedsModifier: keys => `${keys} needs a modifier such as Ctrl, Alt or ⌘`,
  date: 'Date',
  timeZone: zone => `Time zone: ${zone}`,
  dateTimeOutOfRange: 'Choose a time within the allowed range',
  stepFailed: 'failed',
  stepSkipped: 'skipped',
  navigation: 'Navigation',
  openNavigation: 'Menu',
  closeTab: name => `Close ${name}`,
  newTab: 'New tab',
  openTabs: 'Open tabs',
  unsavedChanges: 'Unsaved changes',
  tabClosed: name => `${name} closed`,
  keyboardShortcuts: 'Keyboard shortcuts',
  searchShortcuts: 'Search shortcuts',
  noShortcuts: query => query ? `No shortcuts for “${query}”` : 'No shortcuts',
  generalShortcuts: 'General',
  loadFailed: 'Couldn’t load',
  rowDetails: name => `Details for ${name}`,
  groupRows: count => count === 1 ? '1 row' : `${count} rows`,
  savedView: 'Saved view',
  viewModified: 'Modified',
  resetView: 'Reset',
  updateView: 'Update view',
}
