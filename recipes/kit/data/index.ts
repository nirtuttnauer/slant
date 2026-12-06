import type { KitPiece } from '../../../types'
import Activity from './Activity'
import activityReact from './Activity.tsx?raw'
import SessionsChart from './BarChart'
import barChartReact from './BarChart.tsx?raw'
import Attachments from './FileList'
import fileListReact from './FileList.tsx?raw'
import Meters from './Meters'
import metersReact from './Meters.tsx?raw'
import Pricing from './Pricing'
import pricingReact from './Pricing.tsx?raw'
import StatCards from './StatCards'
import statCardsReact from './StatCards.tsx?raw'
import CheckpointTimeline from './Timeline'
import timelineReact from './Timeline.tsx?raw'
import activityOverviewSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/ActivityOverview.swift?raw'
import UsageDashboard from './UsageDashboard'
import usageDashboardReact from './UsageDashboard.tsx?raw'
import RunDetail from './RunDetail'
import runDetailReact from './RunDetail.tsx?raw'
import attachmentListSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/AttachmentList.swift?raw'
import checkpointTimelineSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/CheckpointTimeline.swift?raw'
import planPickerSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/PlanPicker.swift?raw'
import runDetailSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/RunDetail.swift?raw'
import sessionsBarChartSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/SessionsBarChart.swift?raw'
import statCardsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/StatCards.swift?raw'
import usageDashboardSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/UsageDashboard.swift?raw'
import usageMetersSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Data/UsageMeters.swift?raw'
import './recipes.css'

export const dataPieces: KitPiece[] = [
  { id: 'stat-cards', title: 'Stat cards', size: 'tall', Component: StatCards,
    code: { react: statCardsReact, swift: statCardsSwift, swiftName: 'StatCards' } },
  { id: 'bar-chart', title: 'Sessions by hour', size: 'compact', Component: SessionsChart,
    code: { react: barChartReact, swift: sessionsBarChartSwift, swiftName: 'SessionsBarChart' } },
  { id: 'timeline', title: 'Checkpoint timeline', size: 'tall', Component: CheckpointTimeline,
    code: { react: timelineReact, swift: checkpointTimelineSwift, swiftName: 'CheckpointTimeline' } },
  { id: 'file-list', title: 'Attachments', size: 'tall', Component: Attachments,
    code: { react: fileListReact, swift: attachmentListSwift, swiftName: 'AttachmentList' } },
  { id: 'meters', title: 'Meters', size: 'compact', Component: Meters,
    code: { react: metersReact, swift: usageMetersSwift, swiftName: 'UsageMeters' } },
  { id: 'pricing', title: 'Plan picker', size: 'tall', Component: Pricing,
    code: { react: pricingReact, swift: planPickerSwift, swiftName: 'PlanPicker' } },
  { id: 'activity', title: 'Activity', size: 'tall', Component: Activity,
    code: { react: activityReact, swift: activityOverviewSwift, swiftName: 'ActivityOverview' } },
  { id: 'usage-dashboard', title: 'Usage dashboard', size: 'tall', Component: UsageDashboard,
    code: { react: usageDashboardReact, swift: usageDashboardSwift, swiftName: 'UsageDashboard' } },
  { id: 'run-detail', title: 'Run detail', size: 'tall', Component: RunDetail,
    code: { react: runDetailReact, swift: runDetailSwift, swiftName: 'RunDetail' } },
]
