import type { KitPiece } from '../../../types'
import Alerts from './Alerts'
import Buttons from './Buttons'
import Choices from './Choices'
import VerificationCode from './CodeInput'
import CommandPalette from './CommandBar'
import EntryEditor from './EntryEditor'
import Faq from './Faq'
import FilterBar from './FilterBar'
import Schedule from './Schedule'
import SignUpForm from './SignUpForm'
import StatusChips from './StatusChips'
import Switches from './Switches'
import alertsReact from './Alerts.tsx?raw'
import buttonsReact from './Buttons.tsx?raw'
import choicesReact from './Choices.tsx?raw'
import codeInputReact from './CodeInput.tsx?raw'
import commandBarReact from './CommandBar.tsx?raw'
import entryEditorReact from './EntryEditor.tsx?raw'
import faqReact from './Faq.tsx?raw'
import filterBarReact from './FilterBar.tsx?raw'
import scheduleReact from './Schedule.tsx?raw'
import signUpFormReact from './SignUpForm.tsx?raw'
import statusChipsReact from './StatusChips.tsx?raw'
import switchesReact from './Switches.tsx?raw'
import alertsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/UpdateAlerts.swift?raw'
import buttonsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/ButtonsAndBadges.swift?raw'
import choicesSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/SegmentedAndSlider.swift?raw'
import codeInputSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/VerificationCodeField.swift?raw'
import commandBarSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/CommandBar.swift?raw'
import entryEditorSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/EntryEditor.swift?raw'
import faqSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/DisclosureList.swift?raw'
import filterBarSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/FilterBar.swift?raw'
import scheduleSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/ScheduleForm.swift?raw'
import signUpFormSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/SignUpForm.swift?raw'
import statusChipsSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/AgentStatusList.swift?raw'
import switchesSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Controls/SettingsSwitches.swift?raw'
import './recipes.css'

export const controlPieces: KitPiece[] = [
  { id: 'buttons', title: 'Buttons & badges', Component: Buttons,
    code: { react: buttonsReact, swift: buttonsSwift, swiftName: 'ButtonsAndBadges' } },
  { id: 'status', title: 'Agent status', Component: StatusChips,
    code: { react: statusChipsReact, swift: statusChipsSwift, swiftName: 'AgentStatusList' } },
  { id: 'command', title: 'Command bar', size: 'tall', flush: true, Component: CommandPalette,
    code: { react: commandBarReact, swift: commandBarSwift, swiftName: 'CommandBar' } },
  { id: 'switches', title: 'Switches', Component: Switches,
    code: { react: switchesReact, swift: switchesSwift, swiftName: 'SettingsSwitches' } },
  { id: 'code', title: 'Verification code', Component: VerificationCode,
    code: { react: codeInputReact, swift: codeInputSwift, swiftName: 'VerificationCodeField' } },
  { id: 'choices', title: 'Segmented & slider', Component: Choices,
    code: { react: choicesReact, swift: choicesSwift, swiftName: 'SegmentedAndSlider' } },
  { id: 'alerts', title: 'Alerts', Component: Alerts,
    code: { react: alertsReact, swift: alertsSwift, swiftName: 'UpdateAlerts' } },
  { id: 'faq', title: 'Disclosure', Component: Faq,
    code: { react: faqReact, swift: faqSwift, swiftName: 'DisclosureList' } },
  { id: 'sign-up', title: 'Sign-up form', size: 'tall', Component: SignUpForm,
    code: { react: signUpFormReact, swift: signUpFormSwift, swiftName: 'SignUpForm' } },
  { id: 'filter-bar', title: 'Filter bar', size: 'tall', Component: FilterBar,
    code: { react: filterBarReact, swift: filterBarSwift, swiftName: 'FilterBar' } },
  { id: 'schedule', title: 'Schedule', size: 'tall', Component: Schedule,
    code: { react: scheduleReact, swift: scheduleSwift, swiftName: 'ScheduleForm' } },
  { id: 'entry-editor', title: 'Entry editor', size: 'tall', Component: EntryEditor,
    code: { react: entryEditorReact, swift: entryEditorSwift, swiftName: 'EntryEditor' } },
]
