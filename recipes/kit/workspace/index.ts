import type { KitPiece } from '../../../types'
import AppearancePicker from './AppearancePicker'
import Dialog from './Dialog'
import Feedback from './Feedback'
import ReviewChecks from './ReviewChecks'
import TaskList from './TaskList'
import TicketPanel from './TicketPanel'
import WorkspaceNav from './WorkspaceNav'
import appearanceReact from './AppearancePicker.tsx?raw'
import dialogReact from './Dialog.tsx?raw'
import feedbackReact from './Feedback.tsx?raw'
import reviewReact from './ReviewChecks.tsx?raw'
import taskListReact from './TaskList.tsx?raw'
import ticketReact from './TicketPanel.tsx?raw'
import navReact from './WorkspaceNav.tsx?raw'
import appearanceSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/AppearancePicker.swift?raw'
import dialogSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/ConfirmDialog.swift?raw'
import feedbackSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/FeedbackSheet.swift?raw'
import reviewSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/ReviewChecks.swift?raw'
import taskListSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/TaskList.swift?raw'
import ticketSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/TicketPanel.swift?raw'
import navSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Workspace/WorkspaceNav.swift?raw'
import './workspace.css'

export const workspacePieces: KitPiece[] = [
  { id: 'workspace-nav', title: 'Workspace nav', Component: WorkspaceNav, code: { react: navReact, swift: navSwift, swiftName: 'WorkspaceNav' } },
  { id: 'task-list', title: 'Task list', size: 'tall', Component: TaskList, code: { react: taskListReact, swift: taskListSwift, swiftName: 'TaskList' } },
  { id: 'ticket-panel', title: 'Ticket panel', size: 'tall', Component: TicketPanel, code: { react: ticketReact, swift: ticketSwift, swiftName: 'TicketPanel' } },
  { id: 'review-checks', title: 'Review checks', Component: ReviewChecks, code: { react: reviewReact, swift: reviewSwift, swiftName: 'ReviewChecks' } },
  { id: 'appearance', title: 'Appearance', Component: AppearancePicker, code: { react: appearanceReact, swift: appearanceSwift, swiftName: 'AppearancePicker' } },
  { id: 'dialog', title: 'Dialog', Component: Dialog, code: { react: dialogReact, swift: dialogSwift, swiftName: 'ConfirmDialog' } },
  { id: 'feedback', title: 'Feedback', Component: Feedback, code: { react: feedbackReact, swift: feedbackSwift, swiftName: 'FeedbackSheet' } },
]
