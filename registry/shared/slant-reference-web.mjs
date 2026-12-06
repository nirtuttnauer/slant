// Slant measured against PanelUI's web gallery: its 40 component modules
// (packages/web/src/components in github.com/panel-ui/PanelUI, read
// 2026-10-30), with what Slant does about each. The React Native list is
// shared/slant-reference.mjs; the statuses mean the same here. Internal only:
// `npm run coverage:slant` prints both, and shared/slant-reference-web.test.mjs
// checks the claims against shared/slant-components.mjs and shared/kit.mjs.
//
// Phases: 2 forms, 3 overlays and pickers, 5 feedback and charts, 6 chat and
// AI, 7 pixel and motion, 8 editor and canvas.

export const webReferenceSource = Object.freeze({
  name: 'PanelUI web',
  url: 'https://github.com/panel-ui/PanelUI/tree/main/packages/web/src/components',
  read: '2026-10-30',
  total: 40,
});

const entries = [];
const have = (name, slant = [name]) => entries.push({ name, status: 'have', slant });
// biome-ignore lint/correctness/noUnusedVariables: every entry of this status is closed for now; a later read of the list adds new ones.
const extend = (name, slant, phase, note) => entries.push({ name, status: 'extend', slant, phase, note });
// biome-ignore lint/correctness/noUnusedVariables: every entry of this status is closed for now; a later read of the list adds new ones.
const add = (name, phase, slant = [name]) => entries.push({ name, status: 'add', slant, phase });
const recipe = (name, phase, piece) => entries.push({ name, status: 'recipe', slant: [], phase, piece });
const skip = (name, reason) => entries.push({ name, status: 'skip', slant: [], reason });

have('Alert');
have('AlertDialog', ['Dialog']);
have('Avatar', ['Avatar', 'AvatarStack']);
have('BarPicker');
have('Button');
have('ButtonGroup');
have('Canvas', ['PixelField']);
have('Card');
have('ChoiceCards', ['RadioGroup']);
have('CommandDock');
have('DayGrid');
have('Dialog');
recipe('Feedback', 3, 'feedback');
have('Flow');
skip('Frame', 'Card and List already make a titled tray of rows.');
have('Input', ['Input', 'InputGroup']);
have('Inspector');
have('Kpi', ['StatCard']);
have('Label');
have('LaneBoard');
have('Menu');
have('Message');
have('NotFound');
have('Planet');
have('Prompt', ['PromptInput']);
have('RangeMeter');
have('RollingNumber');
have('Select');
have('Sheet', ['Drawer']);
have('Slider');
have('Soundwave');
have('Stat');
have('Switch');
have('Tabs');
have('Textarea');
have('TiltCard');
have('Timeline', ['Tracks']);
have('Toolbar');
have('Workbench');
have('XYPad');

export const webReference = Object.freeze(entries.map(entry => Object.freeze({ ...entry, slant: Object.freeze(entry.slant) })));
