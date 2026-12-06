import type { KitPiece } from '../../../types'
import AppShell from './AppShell'
import appShellReact from './AppShell.tsx?raw'
import appShellSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/AppShell.swift?raw'
import Assistant from './Assistant'
import assistantReact from './Assistant.tsx?raw'
import BeforeAfter from './BeforeAfter'
import beforeAfterReact from './BeforeAfter.tsx?raw'
import beforeAfterSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/BeforeAfter.swift?raw'
import BuddyEditor from './BuddyEditor'
import buddyEditorReact from './BuddyEditor.tsx?raw'
import buddyEditorSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/BuddyEditor.swift?raw'
import Calendar from './Calendar'
import calendarReact from './Calendar.tsx?raw'
import CodeReview from './CodeReview'
import codeReviewReact from './CodeReview.tsx?raw'
import codeReviewSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/CodeReview.swift?raw'
import DataTable from './DataTable'
import dataTableReact from './DataTable.tsx?raw'
import FileBrowser from './FileBrowser'
import fileBrowserReact from './FileBrowser.tsx?raw'
import LoadingStates from './LoadingStates'
import loadingStatesReact from './LoadingStates.tsx?raw'
import Editor from './Editor'
import editorReact from './Editor.tsx?raw'
import SortMenu from './Menu'
import menuReact from './Menu.tsx?raw'
import Presence from './Presence'
import presenceReact from './Presence.tsx?raw'
import ProgressSteps from './Stepper'
import stepperReact from './Stepper.tsx?raw'
import TaskTabs from './Tabs'
import tabsReact from './Tabs.tsx?raw'
import Toasts from './Toasts'
import toastsReact from './Toasts.tsx?raw'
import assistantSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/AssistantThread.swift?raw'
import calendarSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/MonthCalendar.swift?raw'
import fileBrowserSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/FileBrowser.swift?raw'
import loadingStatesSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/LoadingStates.swift?raw'
import editorSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/EditorWorkbench.swift?raw'
import menuSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/MenuPicker.swift?raw'
import presenceSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/PresenceStack.swift?raw'
import stepperSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/ProgressStepper.swift?raw'
import tableSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/SortableTable.swift?raw'
import tabsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/TabsShowcase.swift?raw'
import toastsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Components/ToastStack.swift?raw'
import './recipes.css'

export const morePieces: KitPiece[] = [
  { id: 'tabs', title: 'Tabs', Component: TaskTabs, code: { react: tabsReact, swift: tabsSwift, swiftName: 'TabsShowcase' } },
  { id: 'presence', title: 'Presence', Component: Presence, code: { react: presenceReact, swift: presenceSwift, swiftName: 'PresenceStack' } },
  { id: 'calendar', title: 'Date range', size: 'tall', Component: Calendar, code: { react: calendarReact, swift: calendarSwift, swiftName: 'MonthCalendar' } },
  { id: 'assistant', title: 'Assistant', size: 'tall', Component: Assistant, code: { react: assistantReact, swift: assistantSwift, swiftName: 'AssistantThread' } },
  { id: 'table', title: 'Sortable table', Component: DataTable, code: { react: dataTableReact, swift: tableSwift, swiftName: 'SortableTable' } },
  { id: 'toasts', title: 'Toasts', Component: Toasts, code: { react: toastsReact, swift: toastsSwift, swiftName: 'ToastStack' } },
  { id: 'menu', title: 'Menu', Component: SortMenu, code: { react: menuReact, swift: menuSwift, swiftName: 'MenuPicker' } },
  { id: 'stepper', title: 'Progress steps', size: 'tall', Component: ProgressSteps, code: { react: stepperReact, swift: stepperSwift, swiftName: 'ProgressStepper' } },
  { id: 'file-browser', title: 'File browser', size: 'tall', Component: FileBrowser, code: { react: fileBrowserReact, swift: fileBrowserSwift, swiftName: 'FileBrowser' } },
  { id: 'buddy-editor', title: 'Buddy editor', size: 'tall', Component: BuddyEditor, code: { react: buddyEditorReact, swift: buddyEditorSwift, swiftName: 'BuddyEditor' } },
  { id: 'loading-states', title: 'Loading and empty states', size: 'tall', Component: LoadingStates, code: { react: loadingStatesReact, swift: loadingStatesSwift, swiftName: 'LoadingStates' } },
  { id: 'editor', title: 'Editor', size: 'tall', Component: Editor, code: { react: editorReact, swift: editorSwift, swiftName: 'EditorWorkbench' } },
  { id: 'before-after', title: 'Before / after', size: 'tall', Component: BeforeAfter, code: { react: beforeAfterReact, swift: beforeAfterSwift, swiftName: 'BeforeAfter' } },
  { id: 'code-review', title: 'Code review', size: 'tall', Component: CodeReview, code: { react: codeReviewReact, swift: codeReviewSwift, swiftName: 'CodeReview' } },
  { id: 'app-shell', title: 'App shell', size: 'tall', Component: AppShell, code: { react: appShellReact, swift: appShellSwift, swiftName: 'AppShell' } },
]
