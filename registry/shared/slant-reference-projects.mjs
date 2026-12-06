// Slant measured against Nir's own apps: the UI pieces they build for
// themselves that Slant lacked when they were read on 2026-10-31, with what
// Slant does about each. The PanelUI lists are shared/slant-reference.mjs and
// shared/slant-reference-web.mjs; the statuses mean the same here. Internal
// only: `npm run coverage:slant` prints all three, and
// shared/slant-reference-projects.test.mjs checks the claims against
// shared/slant-components.mjs and shared/kit.mjs.
//
// Only gaps are listed: what the apps already share with Slant isn't, and
// neither are widgets that only make sense in one app's domain (training
// runs, game HUDs, spending in several currencies). Each entry names the
// projects that build it and a source file in each, as `project:path` from
// the project's root.
//
// Phases: 9 foundations, actions and values; 10 content; 11 app shell and
// navigation; 12 forms and editing state; 13 agents and charts.

export const projectsReferenceSource = Object.freeze({
  name: 'Nir’s projects',
  read: '2026-10-31',
  projects: Object.freeze({
    aftur: 'Aftur (SwiftUI, macOS)',
    'agent-manager': 'agent-manager (Go terminal UI)',
    'agent-manager-browser': 'agent-manager-browser (Go terminal UI)',
    freecode: 'FreeCode (SwiftUI and web)',
    hearth: 'Hearth (React)',
    'last-muster': 'Last Muster (Godot)',
    modelanvil: 'ModelAnvil (React)',
    mosscms: 'MossCMS (React)',
    openebook: 'OpenEbook (React)',
    skyline: 'Skyline (SwiftUI, macOS)',
    'skyline-ios': 'Skyline (SwiftUI, iOS)',
  }),
});

const entries = [];
const have = (name, slant, sources) => entries.push({ name, status: 'have', slant, sources });
const extend = (name, phase, note, sources, slant = [name]) => entries.push({ name, status: 'extend', slant, phase, note, sources });
const add = (name, phase, sources, slant = [name]) => entries.push({ name, status: 'add', slant, phase, sources });
const recipe = (name, phase, piece, sources) => entries.push({ name, status: 'recipe', slant: [], phase, piece, sources });
const later = (name, reason, sources) => entries.push({ name, status: 'later', slant: [], reason, sources });
const skip = (name, reason, sources) => entries.push({ name, status: 'skip', slant: [], reason, sources });

const engine = 'Needs an engine of its own, which Slant does not ship; the app keeps its own.';
const oneApp = 'Only one app builds it; it waits for a second, or a use on the site.';

have('AgentQuestions', ['AgentQuestions'], ['hearth:packages/client/ui-user-questions/src/client/QuestionComposer.tsx', 'aftur:Aftur/Tickets/TicketThread.swift']);
later('ActivityFeed', 'A Timeline with relative times and folded bursts; it waits for RelativeTime and a second app.', ['aftur:Aftur/Workspace/WorkspaceActivityFeed.swift']);
later('AnimatedRows', 'A motion flourish on lists; after the motion tokens settle, as with AnimatedBadge.', ['hearth:packages/client/ui-primitives/src/AnimatedRows.tsx']);
skip('AnnotationLayer', 'Freehand drawing and pinned comments on files are outside a studio kit, as Sketch is.', ['aftur:Aftur/Reading/ReadingViews.swift', 'modelanvil:web/src/components/SpecialistJobs.tsx']);
recipe('App shell', 11, 'app-shell', ['hearth:packages/client/ui-layout/src/client/AppFrame.tsx', 'mosscms:web/src/pages/App.tsx', 'aftur:Aftur/Workspace/SidebarView.swift']);
have('AppSidebar', ['Sidebar'], ['mosscms:web/src/pages/App.tsx', 'openebook:web/src/App.tsx', 'modelanvil:web/src/components/NavigationRail.tsx', 'aftur:Aftur/Workspace/SidebarView.swift', 'hearth:packages/client/ui-layout/src/client/AppFrame.tsx']);
have('ApprovalCard', ['AgentApproval'], ['hearth:packages/client/ui-approval/src/client/ApprovalCard.tsx', 'aftur:Aftur/Workspace/FindingTriage.swift']);
later('AudioPlayer', oneApp, ['openebook:web/src/MiniPlayer.tsx']);
have('Avatar', ['Avatar'], ['aftur:Libraries/Sources/AfturDesign/WorkspaceIdentity.swift']);
have('BarChart', ['BarChart'], ['modelanvil:web/src/components/Charts.tsx']);
have('Breadcrumb', ['Breadcrumb'], ['aftur:Libraries/Sources/AfturDesign/WorkspaceSelection.swift']);
have('Carousel', ['Carousel'], ['mosscms:example-site/src/components/Showcase.tsx']);
have('Checklist', ['Checklist'], ['modelanvil:web/src/components/PreflightChecklist.tsx', 'aftur:Aftur/Tickets/TicketReview.swift', 'mosscms:web/src/pages/SeoAudit.tsx', 'last-muster:game/scripts/campaign_hud.gd']);
recipe('Code review', 10, 'code-review', ['agent-manager:internal/ui/review/', 'aftur:Aftur/Review/ChangedContextReview.swift']);
skip('CodeEditor', engine, ['freecode:Sources/OfflinePractice/CodeEditor.swift']);
have('CodeBlock', ['CodeBlock'], ['hearth:packages/client/ui-primitives/src/ReadBlock.tsx', 'hearth:packages/client/ui-primitives/src/CodeToolbar.tsx']);
have('Combobox', ['Combobox'], ['modelanvil:web/src/components/ResourcePicker.tsx']);
have('CommandBar', ['CommandBar'], ['aftur:Aftur/App/CommandPalette.swift']);
later('CommentThread', oneApp, ['aftur:Aftur/Tickets/TicketThread.swift']);
later('ConflictResolver', oneApp, ['aftur:Aftur/Tickets/TicketTabView.swift']);
skip('ContextMeter', 'Meter and Progress already measure against a target, as with RingChart.', ['hearth:packages/client/ui-conversation/src/client/skeleton/ContextMeter.tsx']);
have('CopyButton', ['CopyButton'], ['aftur:Aftur/Tickets/TicketContinuation.swift', 'modelanvil:web/src/components/Identifier.tsx', 'mosscms:web/src/pages/Settings.tsx', 'skyline:native/Sources/Skyline/DevicePairingView.swift']);
have('Countdown', ['Countdown'], ['hearth:packages/client/ui-chat/src/client/chat/RunningStatus.tsx', 'freecode:Sources/OfflinePractice/ContentView.swift']);
have('DateTimePicker', ['DateTimePicker'], ['mosscms:web/src/pages/EntryEditor.tsx']);
have('DescriptionList', ['DescriptionList'], ['hearth:packages/client/ui-tool/src/client/tool/components/ToolDetails.tsx', 'modelanvil:web/src/components/primitives/Surfaces.tsx']);
have('Dialog', ['Dialog'], ['hearth:packages/client/ui-primitives/src/RiskConfirmation.tsx']);
have('DiffView', ['DiffView'], ['hearth:packages/client/ui-primitives/src/DiffBlock.tsx', 'agent-manager:internal/ui/review/', 'aftur:Aftur/Review/ChangedContextReview.swift', 'freecode:Sources/OfflinePractice/ResultsView.swift']);
skip('DockLayout', 'A docking engine; Splitter and DocumentTabs cover the common case.', ['hearth:packages/client/ui-dockkit/src/components/DockSurface.tsx']);
skip('DocumentViewer', engine, ['hearth:packages/client/ui-sidebar-documentpreview/src/client/pdf/pdf.tsx', 'aftur:Aftur/Reading/ReadingViews.swift']);
have('DocumentTabs', ['DocumentTabs'], ['aftur:Aftur/App/WorkspaceTabStrip.swift', 'hearth:packages/client/ui-dockkit/src/components/DockSurface.tsx']);
recipe('Entry editor', 12, 'entry-editor', ['mosscms:web/src/pages/EntryEditor.tsx']);
have('ErrorSummary', ['ErrorSummary'], ['mosscms:web/src/pages/EntryEditor.tsx']);
later('EventCalendar', 'Calendar with items per day, as Planner is on the PanelUI list; it waits for a second app.', ['aftur:Aftur/Tasks/PlanningWorkspace.swift']);
have('FileDrop', ['FileDrop'], ['hearth:packages/client/ui-attachment/src/DropOverlay.tsx']);
later('FileTypeIcon', 'Icons by file extension belong in the icon pack, with the pack’s next round.', ['hearth:packages/client/ui-primitives/src/FileTypeIcon.tsx']);
have('FilterBar', ['FilterBar'], ['aftur:Aftur/Workspace/WorkspaceListPage.swift']);
later('GradedQuestion', oneApp, ['freecode:Sources/OfflinePractice/QuizViews.swift']);
have('HoverCard', ['HoverCard'], ['hearth:packages/client/ui-primitives/src/HoverCard.tsx', 'aftur:Libraries/Sources/AfturDesign/WorkspaceStructure.swift']);
have('JsonTree', ['JsonTree'], ['hearth:packages/client/ui-primitives/src/JsonTree.tsx', 'modelanvil:web/src/components/DataInspector.tsx']);
have('KeyHintBar', ['KeyHints'], ['agent-manager:internal/ui/frame_legend.go']);
have('KeyValueEditor', ['KeyValueEditor'], ['modelanvil:web/src/components/FormEditors.tsx', 'openebook:web/src/components/PronunciationAdd.tsx', 'freecode:Sources/OfflinePractice/TestCasesView.swift']);
have('LineChart', ['LineChart'], ['modelanvil:web/src/components/Charts.tsx', 'skyline:native/Sources/Skyline/BillingLineChart.swift']);
have('ListItem', ['ListItem'], ['skyline:native/Sources/Skyline/Components.swift']);
skip('LiveTerminal', engine, ['hearth:packages/client/ui-sidebar-terminal/src/client/terminal.tsx', 'agent-manager:internal/ui/focus/']);
skip('LocalizedField', 'Content localization is the CMS’s own model, not a control.', ['mosscms:web/src/components/Fields.tsx']);
have('Markdown', ['Prose'], ['hearth:packages/client/ui-primitives/src/markdown/MarkdownText.tsx', 'mosscms:web/src/components/Markdown.tsx', 'modelanvil:web/src/components/MarkdownResponse.tsx', 'aftur:Aftur/Reading/ReadingViews.swift', 'skyline:native/Sources/Skyline/PluginSetupViews.swift', 'freecode:Sources/OfflinePractice/StatementView.swift']);
have('MarkdownEditor', ['MarkdownEditor'], ['mosscms:web/src/components/MarkdownInput.tsx']);
later('MediaPicker', oneApp, ['mosscms:web/src/components/AssetPicker.tsx']);
have('Menu', ['Menu'], ['hearth:packages/client/ui-primitives/src/MenuGroup.tsx']);
have('Meter', ['Meter'], ['skyline:native/Sources/Skyline/BudgetViews.swift', 'modelanvil:web/src/components/ModelHardwareFit.tsx']);
later('MillerColumns', oneApp, ['hearth:packages/client/ui-directory-picker-browse/src/client/DirectoryBrowser.tsx']);
skip('ModelSelect', 'A recipe over Combobox with grouped options, not a component of its own.', ['hearth:packages/client/ui-model-selection/src/client/ModelSelect.tsx']);
have('PageHeader', ['PageHeader'], ['mosscms:web/src/pages/Content.tsx', 'openebook:web/src/App.tsx']);
later('PathLabel', oneApp, ['hearth:packages/client/ui-primitives/src/PathLabel.tsx']);
later('PeriodStrip', oneApp, ['skyline:native/Sources/Skyline/Components.swift']);
have('PromptInput', ['PromptInput'], ['hearth:packages/client/ui-input-trigger/src/client/MenuView.tsx', 'hearth:packages/client/ui-conversation/src/client/skeleton/InputBar.tsx']);
skip('QRCode', 'Needs an encoder; Skyline keeps its own, as the PanelUI list decided.', ['skyline:native/Sources/Skyline/DevicePairingView.swift']);
skip('QRScanner', 'Device capture is outside the kit, as Camera is.', ['skyline-ios:Skyline/Views/InvitationScannerView.swift']);
later('ReadAlong', oneApp, ['openebook:web/src/ReadAlongPlayer.tsx']);
later('RecordPicker', oneApp, ['mosscms:web/src/components/ReferencePicker.tsx']);
have('RelativeTime', ['RelativeTime'], ['modelanvil:web/src/pages/RunDetailPage.tsx', 'skyline-ios:Skyline/Views/SpendingView.swift', 'aftur:Aftur/Workspace/WorkspaceActivityFeed.swift']);
have('Repeater', ['Repeater'], ['mosscms:web/src/components/Fields.tsx', 'freecode:Sources/OfflinePractice/DesignLabView.swift', 'modelanvil:web/src/components/FormEditors.tsx']);
later('ResponsiveImage', oneApp, ['mosscms:example-site/src/components/ContentImage.tsx']);
have('RevisionCompare', ['FieldDiff'], ['mosscms:web/src/components/RevisionCompare.tsx']);
recipe('Run detail', 13, 'run-detail', ['modelanvil:web/src/pages/RunDetailPage.tsx']);
have('SaveStatus', ['SaveStatus'], ['mosscms:web/src/pages/EntryEditor.tsx', 'aftur:Aftur/Workspace/ProjectOperationFeedbackView.swift', 'modelanvil:web/src/components/Draft.tsx', 'freecode:Sources/OfflinePractice/ContentView.swift']);
have('ScatterPlot', ['ScatterChart'], ['modelanvil:web/src/components/RetrievalComparison.tsx']);
skip('SchemaBuilder', 'Editing a content schema is the CMS’s own screen.', ['mosscms:web/src/components/FieldBuilder.tsx']);
skip('SchemaForm', 'Form state belongs to the app, as with Form; Field, Repeater and KeyValueEditor are the parts.', ['mosscms:web/src/components/Fields.tsx']);
later('ScopeSwitcher', oneApp, ['aftur:Aftur/Workspace/ProjectSwitcher.swift']);
have('SecretInput', ['SecretInput'], ['hearth:packages/client/ui-settings-models/src/client/ApiKeyInput.tsx', 'mosscms:web/src/pages/Settings.tsx', 'agent-manager-browser:internal/ui/settings/envs.go']);
have('SegmentBar', ['SegmentBar'], ['modelanvil:web/src/components/Charts.tsx', 'aftur:Aftur/Workspace/ActiveWork.swift']);
have('Select', ['Select'], ['modelanvil:web/src/components/ResourcePicker.tsx']);
have('ShortcutRecorder', ['ShortcutRecorder'], ['hearth:packages/client/ui-shortcuts/src/client/Editor.tsx', 'agent-manager:internal/ui/settings/keybindings.go', 'last-muster:game/scripts/hud.gd']);
have('ShortcutSheet', ['ShortcutSheet'], ['agent-manager:internal/ui/help/']);
have('SplitButton', ['SplitButton'], ['hearth:packages/client/ui-open-in-app/src/client/OpenTargetButton.tsx', 'aftur:Libraries/Sources/AfturDesign/WorkspaceButtons.swift']);
later('StatusRollup', oneApp, ['agent-manager:internal/ui/rail/rollup.go']);
have('Stepper', ['Stepper'], ['mosscms:web/src/components/OnboardingChecklist.tsx', 'openebook:design/StudioPrimitives.tsx', 'aftur:Aftur/Tickets/HandoffGuide.swift']);
have('Table', ['Table'], ['modelanvil:web/src/components/ui.tsx', 'aftur:Aftur/Tasks/PlanningWorkspace.swift']);
have('AgentTask', ['AgentTask'], ['hearth:packages/client/ui-tool/src/client/tool/ToolCallTree.tsx']);
have('Terminal', ['Terminal'], ['hearth:packages/client/ui-primitives/src/TerminalBlock.tsx']);
have('Toast', ['Toast'], ['hearth:packages/client/ui-primitives/src/Toast.tsx']);
have('Tree', ['Tree'], ['hearth:packages/client/ui-sidebar-files/src/client/FilesBody.tsx', 'agent-manager:internal/ui/rail/']);
have('Waterfall', ['SpanTimeline'], ['hearth:packages/client/ui-trajectory/src/client/TrajectoryTimeline.tsx', 'openebook:web/src/components/PerformanceView.tsx', 'aftur:Aftur/Tasks/PlanningWorkspace.swift']);

export const projectsReference = Object.freeze(entries
  .map(entry => Object.freeze({ ...entry, slant: Object.freeze(entry.slant), sources: Object.freeze(entry.sources) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en')));
