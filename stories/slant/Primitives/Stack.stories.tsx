import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Button, Card, Input, Kbd, List, ListItem, Pixel, Row, Stack, Text, TypingDots, VisuallyHidden } from '@tutn/slant'
import { expect } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Stack',
  component: Stack,
  subcomponents: { Row },
  tags: ['slant'],
  ...slantStory,
  args: { gap: 10 },
  render: args => <Stack {...args}><Badge>One</Badge><Badge>Two</Badge><Badge>Three</Badge></Stack>,
} satisfies Meta<typeof Stack>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Rows: Story = {
  render: () => <Stack gap={12}>
    <Row justify="between"><Badge>Start</Badge><Badge>End</Badge></Row>
    <Row gap={4}><Badge>Tight</Badge><Badge>gap</Badge></Row>
  </Stack>,
}

// Every primitive forwards its ref to its root element, the one carrying its sl- class.
const refs = {
  stack: createRef<HTMLElement>(), row: createRef<HTMLElement>(), card: createRef<HTMLElement>(), text: createRef<HTMLElement>(),
  list: createRef<HTMLElement>(), item: createRef<HTMLElement>(), kbd: createRef<HTMLElement>(), hidden: createRef<HTMLElement>(),
  badge: createRef<HTMLSpanElement>(), pixel: createRef<HTMLSpanElement>(), dots: createRef<HTMLSpanElement>(),
  input: createRef<HTMLInputElement>(), button: createRef<HTMLButtonElement>(),
}
export const ForwardsRefs: Story = {
  name: 'Forwards refs',
  render: () => <Stack ref={refs.stack} as="section" aria-label="Refs">
    <Row ref={refs.row} as="header"><Badge ref={refs.badge}>One</Badge><Pixel ref={refs.pixel} /><TypingDots ref={refs.dots} /></Row>
    <Card ref={refs.card} as="article"><Text ref={refs.text} as="h2">Title</Text></Card>
    <List ref={refs.list} as="ol"><ListItem ref={refs.item}>Row <Kbd ref={refs.kbd}>K</Kbd></ListItem></List>
    <Input ref={refs.input} aria-label="Name" />
    <Button ref={refs.button}>Go<VisuallyHidden ref={refs.hidden}> now</VisuallyHidden></Button>
  </Stack>,
  play: async () => {
    const roots: [keyof typeof refs, string, string][] = [
      ['stack', 'SECTION', 'sl-stack'], ['row', 'HEADER', 'sl-row'], ['card', 'ARTICLE', 'sl-card'], ['text', 'H2', 'sl-text'],
      ['list', 'OL', 'sl-list'], ['item', 'LI', 'sl-list-item'], ['kbd', 'KBD', 'sl-kbd'], ['hidden', 'SPAN', 'sl-sr'],
      ['badge', 'SPAN', 'sl-badge'], ['pixel', 'SPAN', 'sl-pixel'], ['dots', 'SPAN', 'sl-dots'], ['input', 'INPUT', 'sl-input'], ['button', 'BUTTON', 'sl-btn'],
    ]
    for (const [name, tag, className] of roots) {
      const node = refs[name].current
      await expect(node?.tagName, name).toBe(tag)
      await expect(node, name).toHaveClass(className)
    }
  },
}

export const DocsDemo = docsDemo('layout')
