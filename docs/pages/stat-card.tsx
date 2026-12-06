import { List, StatCard } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

// Percentage points, for a figure that is already a percent.
const points = (delta: number) => `${delta < 0 ? '−' : '+'}${Math.abs(delta)} pts`
const hours = (n: number) => `${n} h`

function Demo() {
  return <List>
    <StatCard as="li" label="Checkpoints saved" value="1,284" delta={12.4} series={[140, 162, 155, 190, 176, 214, 247]} />
    <StatCard as="li" label="Avg. handoff" value="42s" delta={-18} lowerIsBetter series={[58, 55, 51, 49, 47, 44, 42]} />
    <StatCard as="li" label="Success rate" value="97.8%" delta={1.2} format={points} />
    <StatCard as="li" label="Focus hours" value="26.5 h" progress={{ value: 26.5, target: 40, format: hours }} />
    <StatCard as="li" label="Reviews done" value="52" progress={{ value: 52, target: 50, caption: 'Weekly goal met' }} />
    <StatCard as="li" label="Open tasks" value="17" />
  </List>
}

// Stat card: a headline number with a label, and optionally a delta, a
// sparkline and a bar toward a target.
const page: DocPage = {
  Demo,
  piece: pieceById('stat-cards'),
  usage: `import { List, StatCard } from '@tutn/slant'

<StatCard label="Checkpoints saved" value="1,284" delta={12.4} series={[140, 162, 155, 190, 176, 214, 247]} />

// Lower is better: a negative delta reads as good.
<StatCard label="Avg. handoff" value="42s" delta={-18} lowerIsBetter series={[58, 55, 51, 49, 47, 44, 42]} />

// format writes the badge. The default is a signed percent: +12.4%, −18%.
<StatCard label="Success rate" value="97.8%" delta={1.2} format={delta => \`\${delta < 0 ? '−' : '+'}\${Math.abs(delta)} pts\`} />

// Progress toward a target: a bar under the figure, captioned "66% of 40 h".
<StatCard label="Focus hours" value="26.5 h" progress={{ value: 26.5, target: 40, format: n => \`\${n} h\` }} />

// At or over the target the bar is full, in the success colour; a caption of your own.
<StatCard label="Reviews done" value="52" progress={{ value: 52, target: 50, caption: 'Weekly goal met' }} />

// Just the number: leave out delta, series and progress.
<StatCard label="Open tasks" value="17" />

// Inside a List, render each card as an li.
<List>{stats.map(stat => <StatCard key={stat.label} as="li" {...stat} />)}</List>`,
  components: ['StatCard'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, other attributes and the ref go on the root, a div or (with as="li") an li.' },
  ],
  a11y: [
    'The label and the figure are paragraphs and the delta is text, so a screen reader reads them in that order: "Avg. handoff, 42s, −18%".',
    'The badge\'s tone (success or danger) says whether the change is good, but colour alone doesn\'t reach everyone. The sign is in the text; if good or bad matters, say it in the label or beside the card.',
    'The card\'s sparkline is decorative (`aria-hidden`): the figure and the delta carry the data. For a trend people should hear, use a standalone Sparkline with a `label`.',
    'The `progress` bar is a `role="meter"` named by the card\'s label and described by its caption: "Focus hours", then "66% of 40 h". Its `aria-valuemin` is 0, `aria-valuemax` the target and `aria-valuenow` the value, stopped at the target, so 52 of 50 reports 50 while the default caption says 104%.',
    'The bar turns to the success colour when the target is met, and the default caption says it in text (104%); a caption of your own should too, as "Weekly goal met" does. With `caption: false` the meter has no description, so put the target in the label.',
    'Inside a List, pass `as="li"` so each card is a real list item.',
  ],
  notes: <>
    <p>StatCard is read-only: it shows what you pass and keeps no state. To switch periods, swap the props; a new <code>series</code> replays the sparkline's draw-in, as the Stat cards piece's range toggle does.</p>
    <h3>Targets</h3>
    <p><code>progress</code> takes <code>&#123; value, target, format?, caption? &#125;</code> and draws a slim bar under the figure, full once the value reaches the target. The caption defaults to the root's <code>messages.ofTarget</code>, "66% of 40 h": the percent rounded and not capped, so 52 of 50 reads "104% of 50", and the target written by <code>progress.format</code> (<code>toLocaleString()</code> by default). Pass <code>progress.caption</code> to write your own, or <code>false</code> for none. A new value eases the bar across; under reduced motion it moves at once.</p>
    <p>For a figure on its own, without a card's rule, delta or sparkline, use a <a href="/lab/slant/docs/stat">Stat</a>; for a reading on a scale, a <a href="/lab/slant/docs/range-meter">RangeMeter</a>.</p>
  </>,
  related: ['stat', 'sparkline', 'meter', 'range-meter'],
}

export default page
