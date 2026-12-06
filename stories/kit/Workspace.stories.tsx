import type { Meta, StoryObj } from '@storybook/react-vite'
import { KitPiece, kitDocs } from '../support/kit'

const meta = {
  title: 'TUTN Kit/Workspace',
  parameters: {
    docs: { description: { component: 'Aftur’s components, redrawn as toolkit widgets: a project rail, a task list, a ticket, review checks, appearance settings, modal dialogs, and a feedback sheet. They share a small widget layer (a fixed control scale, a selection pill, a status mark and status menu) and still take colour and radius from the four themes.' } },
  },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

export const WorkspaceNav: Story = { name: 'Workspace nav', render: () => <KitPiece id="workspace-nav" />, parameters: kitDocs('workspace-nav') }
export const TaskList: Story = { name: 'Task list', render: () => <KitPiece id="task-list" />, parameters: kitDocs('task-list') }
export const TicketPanel: Story = { name: 'Ticket panel', render: () => <KitPiece id="ticket-panel" />, parameters: kitDocs('ticket-panel') }
export const ReviewChecks: Story = { name: 'Review checks', render: () => <KitPiece id="review-checks" />, parameters: kitDocs('review-checks') }
export const Appearance: Story = { render: () => <KitPiece id="appearance" />, parameters: kitDocs('appearance') }
export const Dialog: Story = { render: () => <KitPiece id="dialog" />, parameters: kitDocs('dialog') }
export const Feedback: Story = { render: () => <KitPiece id="feedback" />, parameters: kitDocs('feedback') }
