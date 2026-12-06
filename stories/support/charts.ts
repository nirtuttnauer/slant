import { expect, waitFor, within } from 'storybook/test'

// Helpers for the chart stories: the plot is one tab stop (a group with the
// "chart" role description), the keyboard walk speaks through the root's
// polite live region, and the tooltip is a visual-only element.

export const chartPlot = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('group', { name })

// The polite announcer of the story's <Slant> root ends up saying `text`.
export const expectAnnounced = (canvasElement: HTMLElement, text: string) => waitFor(() =>
  expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).toHaveTextContent(text))

export const chartTooltip = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLElement>('.sl-chart-tooltip')

// The tooltip is up and reads `text` (its title, then each value and series name).
export const expectTooltip = (canvasElement: HTMLElement, text: string) => waitFor(() =>
  expect(chartTooltip(canvasElement)).toHaveTextContent(text))

export const expectNoTooltip = (canvasElement: HTMLElement) => waitFor(() => expect(chartTooltip(canvasElement)).toBeNull())
