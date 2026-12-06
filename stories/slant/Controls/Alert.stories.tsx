import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert, Button, Stack } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Controls/Alert',
  component: Alert,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Update ready', children: 'Restart to install version 2.4.', tone: 'accent', onDismiss: fn() },
} satisfies Meta<typeof Alert>
export default meta
type Story = StoryObj<typeof meta>

// A status by default, with the shared dismiss button.
export const Playground: Story = {
  play: async ({ args, canvasElement }) => {
    const alert = within(canvasElement).getByRole('status')
    await expect(alert).toHaveTextContent('Update ready')
    await userEvent.click(within(alert).getByRole('button', { name: 'Dismiss' }))
    await expect(args.onDismiss).toHaveBeenCalledTimes(1)
  },
}

export const Tones: Story = {
  render: args => <Stack gap={10}>
    <Alert {...args} tone="accent" title="Update ready" action={<Button size="sm">Restart</Button>} />
    <Alert {...args} tone="success" title="Backed up">Every checkpoint is in the cloud.</Alert>
    <Alert {...args} tone="danger" role="alert" title="Sync failed">Check your connection and try again.</Alert>
  </Stack>,
}

export const WithProgress: Story = { name: 'With progress', args: { title: 'Downloading', children: undefined, progress: 64 } }

function Announcing() {
  const [attempts, setAttempts] = useState(1)
  return <Stack gap={10}>
    <Alert announce title="Update ready">Restart to install version 2.4.</Alert>
    <Alert announce tone="danger" title={attempts > 1 ? `Sync failed ${attempts} times` : 'Sync failed'}
      action={<Button size="sm" onClick={() => setAttempts(count => count + 1)}>Retry</Button>}>
      Check your connection and try again.
    </Alert>
  </Stack>
}

// With announce, the title and a string body are spoken through the root's
// live regions, politely, or assertively for warning and danger, and again
// whenever the title changes. The alerts themselves carry no live role.
export const Announce: Story = {
  render: () => <Announcing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const polite = canvasElement.querySelector('[data-sl-announcer="polite"]')
    const assertive = canvasElement.querySelector('[data-sl-announcer="assertive"]')
    await waitFor(() => expect(polite).toHaveTextContent('Update ready. Restart to install version 2.4.'))
    await waitFor(() => expect(assertive).toHaveTextContent('Sync failed. Check your connection and try again.'))
    await expect(canvas.queryAllByRole('status')).toHaveLength(0)
    await expect(canvas.queryAllByRole('alert')).toHaveLength(0)

    // Both alerts re-render; only the one whose title changed speaks again.
    if (polite) polite.textContent = ''
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(assertive).toHaveTextContent('Sync failed 2 times. Check your connection and try again.'))
    await expect(polite).toBeEmptyDOMElement()
  },
}

export const DocsDemo = docsDemo('alert')
