import { BarChart, Stack, Text } from '@tutn/slant'

const hours = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22']
const sessions = [64, 38, 22, 96, 284, 431, 512, 603, 548, 417, 356, 189]
const data = hours.map((hour, index) => ({ label: `${hour}:00`, value: sessions[index] }))
const peak = sessions.indexOf(Math.max(...sessions))
const total = sessions.reduce((sum, value) => sum + value, 0)

// Sessions by hour. The chart is one tab stop; the arrow keys walk the hours,
// each step is announced, and the hour under the cursor or pointer shows its value.
export default function SessionsChart() {
  return <Stack gap={12}>
    <Text muted className="rc-chart-total"><strong>{total.toLocaleString('en')}</strong> sessions today</Text>
    <BarChart data={data} label="Agent sessions by hour" unit="sessions" ticks={['00:00', '06:00', '12:00', '18:00', '23:00']} defaultActive={peak} />
  </Stack>
}
