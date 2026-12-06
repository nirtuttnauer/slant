import type { Meta, StoryObj } from '@storybook/react-vite'
import { KitPiece, kitDocs } from '../support/kit'

const meta = {
  title: 'TUTN Kit/Data',
  parameters: {
    docs: { description: { component: 'Numbers, charts, and lists that carry data: the pieces that report on something. The decorative parts (sparklines, trend arrows) are hidden from assistive technology; the text carries the data.' } },
  },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

export const StatCards: Story = { name: 'Stat cards', render: () => <KitPiece id="stat-cards" />, parameters: kitDocs('stat-cards') }
export const SessionsByHour: Story = { name: 'Sessions by hour', render: () => <KitPiece id="bar-chart" />, parameters: kitDocs('bar-chart') }
export const CheckpointTimeline: Story = { name: 'Checkpoint timeline', render: () => <KitPiece id="timeline" />, parameters: kitDocs('timeline') }
export const Attachments: Story = { render: () => <KitPiece id="file-list" />, parameters: kitDocs('file-list') }
export const Meters: Story = { render: () => <KitPiece id="meters" />, parameters: kitDocs('meters') }
export const PlanPicker: Story = { name: 'Plan picker', render: () => <KitPiece id="pricing" />, parameters: kitDocs('pricing') }
export const Activity: Story = { render: () => <KitPiece id="activity" />, parameters: kitDocs('activity') }
export const UsageDashboard: Story = { name: 'Usage dashboard', render: () => <KitPiece id="usage-dashboard" />, parameters: kitDocs('usage-dashboard') }
export const RunDetail: Story = { name: 'Run detail', render: () => <KitPiece id="run-detail" />, parameters: kitDocs('run-detail') }
