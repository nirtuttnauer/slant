# Stepper

Progress steps. Completed steps are checked, failed ones crossed, skipped ones dashed; a current one carries the slanted pixel and aria-current="step". A step's own status wins; the rest follow `current`. Each step's state is read out after its name, in the root's words (messages.stepComplete and the rest). A step's body and action sit under its name and detail.

```tsx
import { Stepper } from '@tutn/slant'
```

- Group: navigation. Since 0.1.0, stable.
- Docs: [Stepper](https://tutn.io/lab/slant/docs/stepper)
- Source: [react/src/navigation/Stepper.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/Stepper.tsx)

## Usage

```tsx
import { Button, Slant, Stepper, Text } from '@tutn/slant'

const steps = [
  { name: 'Plan', detail: 'Goal and checks agreed' },
  { name: 'Build', detail: 'Agent works from the checkpoint' },
  { name: 'Ship' },
]

// Steps before `current` are complete; `current` equal to steps.length means all done.
<Stepper steps={steps} current={1} label="Release progress" />

// A status per step, for steps that finish out of order, fail or are skipped.
// body and action sit under the name and the detail.
<Stepper label="Set up the site" steps={[
  { name: 'Connect the domain', status: 'complete' },
  { name: 'Import posts', status: 'failed', detail: '3 posts had no title',
    action: <Button size="sm" onClick={retry}>Retry</Button> },
  { name: 'Invite editors', status: 'skipped' },
  { name: 'Publish', status: 'current', body: <Text>Review the home page, then publish.</Text> },
]} />

// Both: a step's own status wins, and the steps without one follow current.
<Stepper current={2} label="Release run" steps={[
  { name: 'Build' }, { name: 'Lint', status: 'failed' }, { name: 'Test' }, { name: 'Ship' },
]} />

// Each step's state is read out after its name, in the root's words.
<Slant messages={{ stepComplete: 'terminé', stepCurrent: 'en cours', stepUpcoming: 'à venir', stepFailed: 'échoué', stepSkipped: 'ignoré' }}>
  <Stepper steps={steps} current={1} label="Avancement" />
</Slant>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Stepper`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `StepperStep[]` | **required** | The steps, in order. |
| `current` | `number` | — | Index of the current step: earlier steps are complete, later ones upcoming. `steps.length` marks every step complete. It sets only the steps without a `status` of their own; leave it out and those steps are upcoming. |
| `label` | `string` | — | The list's accessible name. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `StepperStep` | `{ name: ReactNode; detail?: ReactNode; status?: StepperStatus; body?: ReactNode; action?: ReactNode }` | — | One entry of steps: its name, a line under it, its own state (which wins over current), content under those, and a control at the end. |
| `StepperStatus` | `'complete' \| 'current' \| 'failed' \| 'skipped' \| 'upcoming'` | — | A step's state, from its own status, else from current, else upcoming. |
| `…rest` | `HTMLAttributes<HTMLOListElement>` | — | className, style, other attributes and the ref go on the <ol>. |

## Notes

### States

A step’s state comes from its own `status` first. Steps without one follow `current` as they always have: earlier steps complete, that step current, later ones upcoming, and `current` equal to `steps.length` marks them all complete. With neither, a step is upcoming. So a run that moves in order needs only `current`; an onboarding checklist whose steps finish in any order gives each step its `status` and leaves `current` out; and a release run can do both, moving `current` along while a step that failed says so.

### Marks and connectors

A complete step is checked on an accent fill, a current one carries the slanted pixel in an accent outline, a failed one is crossed on a danger fill, a skipped one shows a muted dash, and an upcoming one is empty. The line down to the next step is accent after a complete step and the plain line after any other, failed and skipped included, so the accent runs only through what is done. Each step’s `<li>` carries its state as `data-state`.

### Body and action

`body` renders in `.sl-step-content` under the name and the detail: instructions, a short form, a link. `action` renders after it in `.sl-step-action`, a wrapping row, so a Retry or a pair of buttons sits at the end of the step. Slant spaces them but leaves your content’s own styles alone. A step can have either without the other.

### Right to left

Under `dir="rtl"` the layout mirrors: the marks and their connector move to the right edge, and names, bodies and actions start from the right.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches back and next |
| Enter / Space | moves a step |

## Accessibility

- Step changes announce through a live region.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Slant](Slant.md): The themed root.
- [Text](Text.md): The kit's text styles.

## Lab recipes

- [Progress steps](https://tutn.io/lab/progress-steps): A multi-step flow with the current step marked and back and next controls. SwiftUI twin: `ProgressStepper`.

## Styles

Classes: `sl-step`, `sl-step-action`, `sl-step-content`, `sl-step-detail`, `sl-step-mark`, `sl-step-name`, `sl-steps`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-bg`, `--sl-danger`, `--sl-duration-base`, `--sl-font-size-lg`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-space-sm`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
