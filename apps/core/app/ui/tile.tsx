import type { Handle } from 'remix/component'

import { Sparkline } from './chart.tsx'

// Label above value, as Core-MIA's "Ekosistem" tiles; used wherever numbers stand side by side.
export function Tile(handle: Handle<{ label: string; value: string; note?: string; bad?: boolean; spark?: number[] }>) {
  return () => {
    let { label, value, note, bad, spark } = handle.props
    return (
      <div class={spark ? 'tile tile-spark' : 'tile'}>
        <div class="tile-text">
          <span>{label}</span>
          <b class={bad ? 'bad' : undefined}>{value}</b>
          {note && <small>{note}</small>}
        </div>
        {spark && <Sparkline values={spark} />}
      </div>
    )
  }
}
