import { useRef, useState, type ReactNode } from 'react'
import { Button, Loader, loaderVariants, PauseIcon, Row, Segmented, Stack, Text, type LoaderVariant } from '@tutn/slant'
import { useAnimationGate } from '../../../docs/useAnimationGate'
import { loaderCopy } from '../../loaders/variants'

const options = loaderVariants.map(variant => ({ value: variant, label: loaderCopy[variant].short }))

// One Loader, nine figures: choosing a variant redraws the stage. It runs only
// while on screen, in a visible tab, unpaused and with motion allowed; under
// reduced motion every figure rests in a still frame and pause goes away.
// `children` renders under the controls with the same running state (the
// docs page puts all nine there).
export default function LoaderShowcase({ children }: { children?: (running: boolean) => ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const [variant, setVariant] = useState<LoaderVariant>('pixel-cube')
  const [paused, setPaused] = useState(false)
  const { running, reduced } = useAnimationGate(root, paused)
  return <Stack ref={root} gap={12}>
    <div className="rc-loader-stage"><Loader variant={variant} running={running} /></div>
    <Segmented className="rc-loader-variants" options={options} value={variant} onValueChange={setVariant} label="Loader variant" />
    <Row justify="between">
      <Stack gap={2}>
        <Text variant="title" as="span">{loaderCopy[variant].title}</Text>
        <Text variant="mono" muted>variant="{variant}"</Text>
      </Stack>
      {!reduced && <Button size="sm" variant="ghost" className="rc-loader-pause" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        <PauseIcon size={14} />Pause
      </Button>}
    </Row>
    {children?.(running)}
  </Stack>
}
