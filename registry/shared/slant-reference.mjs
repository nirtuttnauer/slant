// Slant measured against a reference library: every component module in
// PanelUI's index (a React Native kit, read 2026-10-30), with what Slant does
// about it. Internal only; the site never shows it. `npm run coverage:slant`
// prints the counts, and shared/slant-reference.test.mjs checks the claims
// against shared/slant-components.mjs and shared/kit.mjs.
//
//   have    a Slant component covers it (`slant` names it)
//   extend  the component exists but lacks something (`note`, closed in `phase`)
//   add     a new component, planned for `phase` (`slant` is its planned name)
//   recipe  a Lab recipe composed from components (`piece` is its kit id)
//   later   in scope, not in this expansion (`reason`)
//   skip    out of scope (`reason`)

export const referenceSource = Object.freeze({
  name: 'PanelUI',
  url: 'https://panelui.dev/docs/components',
  read: '2026-10-30',
  total: 141,
});

export const referenceStatuses = Object.freeze(['have', 'extend', 'add', 'recipe', 'later', 'skip']);

// The phases that have shipped in full. Phases run in parallel and take their
// version number when they merge, so a phase adds itself here as it merges;
// the reference tests then fail on anything of that phase still open. Phase
// 3 shipped in two parts, P3a (overlays) and P3b (pickers), and counts from P3b.
export const shippedPhases = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);

export const referenceGroups = Object.freeze([
  'Actions', 'Forms and input', 'Overlays', 'Navigation', 'Layout and structure',
  'Data', 'Charts', 'Feedback and status', 'Media and motion', 'AI components',
]);

let group;
const entries = [];
const section = name => { group = name; };
const have = (name, slant = [name]) => entries.push({ name, group, status: 'have', slant });
// biome-ignore lint/correctness/noUnusedVariables: every entry of this status is closed for now; a later read of the list adds new ones.
const extend = (name, slant, phase, note) => entries.push({ name, group, status: 'extend', slant, phase, note });
const add = (name, phase, slant = [name]) => entries.push({ name, group, status: 'add', slant, phase });
const recipe = (name, phase, piece) => entries.push({ name, group, status: 'recipe', slant: [], phase, piece });
const later = (name, reason) => entries.push({ name, group, status: 'later', slant: [], reason });
const skip = (name, reason) => entries.push({ name, group, status: 'skip', slant: [], reason });

const touch = 'A touch gesture with no keyboard or pointer equivalent worth a component on the web.';
const chartScope = 'Outside the curated chart set (line, area, bar, pie, heatmap); the chart core (charts/core) can draw it if it is ever needed.';

section('Actions');
have('Button');
have('ButtonGroup');
have('Chip');
have('ContextMenu');
skip('Fab', 'A floating action button is a mobile pattern; pages put primary actions in place.');
have('Menu');
have('ProgressButton', ['HoldButton']);
recipe('SelectionMode', 4, 'file-browser');
skip('SlideButton', `${touch} HoldButton covers press-to-confirm.`);
skip('StackCard', touch);
skip('Swipe', `${touch} Menu and ContextMenu carry row actions.`);
have('ToggleButton', ['ToggleButton', 'ToggleGroup']);

section('Forms and input');
have('Calendar');
have('Checkbox', ['Checkbox', 'CheckboxGroup']);
later('ColorPicker', 'A large picker with no current use on the site.');
have('Combobox');
have('DatePicker');
have('DateTimePicker');
have('Field');
have('FileUpload', ['FileDrop']);
skip('Form', 'Form state belongs to the app; Slant controls submit natively, so any form library works with them.');
have('Input');
have('InputGroup');
have('Label');
have('MarkdownEditor');
have('NumberInput');
have('OtpInput', ['CodeInput']);
skip('Questionnaire', 'A flow rather than a component: Stepper and Field compose it.');
have('RadioGroup');
have('Rating');
have('SearchBar', ['SearchField']);
have('Select');
skip('Signature', 'Freehand drawing is outside a studio kit.');
have('Slider');
have('Switch');
have('TagInput');
have('Textarea');
have('ThemeSelector');
have('TimePicker', ['TimeField']);

section('Overlays');
have('BottomSheet', ['Drawer']);
have('Dialog');
have('Drawer');
recipe('Feedback', 3, 'feedback');
have('Popover');
have('Toast');
have('Tooltip');

section('Navigation');
have('Breadcrumb');
have('Pagination');
skip('SectionProgress', 'TableOfContents covers section progress on the web.');
have('SectionRail', ['TableOfContents']);
have('Sortable', ['LaneBoard']);
have('Steps', ['Stepper']);
have('Tabs');
later('Tour', 'Needs Popover first, and nothing on the site asks for one.');
have('Tree');

section('Layout and structure');
have('Accordion');
have('Card');
have('Carousel');
have('Collapsible', ['Disclosure']);
have('Direction', ['Slant']);
skip('Frame', 'Card and List already make a titled tray of rows.');
later('GridItem', 'The Lab wall has a bento grid of its own; promote it when a second page needs one.');
have('ImageViewer');
have('Item', ['ListItem']);
skip('PageHeader', 'A social-profile header with no place in a tool kit.');
skip('ScrollBlur', 'ScrollArea fades its edges instead.');
skip('ScrollCanvas', 'Scroll-driven artwork, not a reusable control.');
have('ScrollFade', ['ScrollArea']);
skip('ScrollHeader', 'A native navigation-bar pattern.');
have('Separator');
skip('Sketch', 'Freehand drawing is outside a studio kit.');
have('Splitter');
skip('SplitView', 'Native sheet detents; Splitter covers resizable panes on the web.');
have('Surface', ['Card']);
have('Typography', ['Text']);

section('Data');
have('Countdown');
have('Flow');
have('Kpi', ['StatCard']);
skip('Leaderboard', 'A recipe over Table and Meter if it is ever needed.');
skip('Map', 'Needs vector map data and a projection library.');
later('Planner', 'Calendar with content per day; wait for a real use.');
have('Table');
have('Timeline');

section('Charts');
have('AreaChart');
have('BarChart');
later('BubbleChart', chartScope);
skip('BumpChart', chartScope);
skip('CandlestickChart', 'Financial charting is outside the kit.');
have('FunnelChart', ['Funnel']);
have('HeatmapChart', ['Heatmap']);
skip('HexChart', chartScope);
have('LineChart');
later('LiveLineChart', 'LineChart with a moving window, once LineChart exists.');
skip('MirrorAreaChart', chartScope);
have('PieChart');
skip('Plot', 'The chart core stays internal rather than becoming a grammar of graphics.');
skip('PolarAreaChart', chartScope);
skip('PyramidChart', chartScope);
skip('RadarChart', chartScope);
skip('RingChart', 'Meter and Progress already measure against a target.');
skip('SankeyChart', chartScope);
have('ScatterChart');
skip('TreemapChart', chartScope);
skip('WaterfallChart', chartScope);

section('Feedback and status');
have('Alert');
later('AnimatedBadge', 'A motion flourish on Badge; after the motion tokens settle.');
have('Badge');
have('EmptyState');
have('Loader');
have('Marker');
have('Meter');
have('Progress');
have('Skeleton');
have('Spinner');

section('Media and motion');
have('Attachment', ['FileItem']);
have('Avatar');
skip('AvatarCropper', 'Image editing is outside the kit.');
skip('Camera', 'Device capture is outside the kit.');
skip('CircularText', 'Decorative type; the site draws its own.');
have('Compare');
skip('FlipCard', 'A motion novelty with no use in the Lab.');
later('Marquee', 'Possible for the site chrome; no component needs it yet.');
have('Message');
have('MessageScroller', ['Thread']);
skip('Post', 'A social card with no place in a tool kit.');
skip('QRCode', 'Needs an encoder; out of scope.');
skip('ScrollText', 'Scroll-driven type, not a reusable control.');
skip('Support', 'A help screen is a page, not a component.');
later('TextAnimation', 'RollingNumber covers its sliding and counting modes; typing, rotating and scrolling text wait for a use.');

section('AI components');
have('AIInput', ['PromptInput']);
have('CodeBlock');
skip('ImageGeneration', 'Image generation has no place in the studio’s tools yet.');
skip('Panelside', 'A native navigation pattern that moves the app aside.');
have('Plan', ['AgentPlan']);
have('Reasoning');
have('Response', ['Prose']);
have('Shimmer');
have('Soundwave');
have('Sources');
have('Task', ['AgentTask']);
have('ThinkingOrb', ['Loader']);

export const slantReference = Object.freeze(entries.map(entry => Object.freeze({ ...entry, slant: Object.freeze(entry.slant) })));
