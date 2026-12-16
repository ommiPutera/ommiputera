import type { Handle } from 'remix/component'

import { niceMax } from '../data/trend.ts'

const num = (v: number) => v.toLocaleString('id-ID')

// Core-MIA's Sparkline: 120×40, smooth bezier, area at 12%, 10% headroom, no axes. All zero → nothing drawn
// (a flat line at the floor reads like a stray underline).
export function Sparkline(handle: Handle<{ values: number[] }>) {
  return () => {
    let v = handle.props.values
    if (v.length < 2 || v.every((x) => x === 0)) return <svg class="spark" viewBox="0 0 120 40" aria-hidden="true" />
    let lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo || 1) * 0.1
    let x = (i: number) => (i * 120) / (v.length - 1)
    let y = (n: number) => 40 - ((n - lo + pad) / (hi - lo + 2 * pad)) * 40
    let line = v.map((n, i) => (i ? `C${(x(i - 1) + x(i)) / 2},${y(v[i - 1])} ${(x(i - 1) + x(i)) / 2},${y(n)} ${x(i)},${y(n)}` : `M0,${y(n)}`)).join(' ')
    return (
      <svg class="spark" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
        <path class="spark-area" d={`${line} L120,40 L0,40 Z`} />
        <path class="spark-line" d={line} />
      </svg>
    )
  }
}

// Core-MIA's bar chart: 3 grid lines, y labels at 0/half/max, first and last x label, stacked series from the bottom.
// Heights are SVG height attributes because the CSP allows no inline styles; the tooltip is CSS (:hover/:focus) so it
// also opens on an iPhone tap.
export function Bars(handle: Handle<{ series: string[]; buckets: { label: string; values: number[] }[]; unit: string }>) {
  return () => {
    let { series, buckets, unit } = handle.props
    let max = niceMax(Math.max(0, ...buckets.map((b) => b.values.reduce((a, v) => a + v, 0))))
    return (
      <div class="bars">
        <div class="bars-y" aria-hidden="true">
          <span>{num(max)}</span>
          <span>{num(max / 2)}</span>
          <span>0</span>
        </div>
        <div class="bars-plot">
          <div class="bars-cols">
            {buckets.map((b) => {
              let total = b.values.reduce((a, v) => a + v, 0)
              return (
                <div class="bar-col" tabindex={0} aria-label={`${b.label}: ${series.map((s, i) => `${s} ${num(b.values[i])}`).join(', ')} ${unit}`}>
                  {total === 0 && <span class="bar-zero" />}
                  {b.values.map((v, i) => v > 0 && <svg class={`bar s${i + 1}`} width="100%" height={`${(v / max) * 100}%`} aria-hidden="true" />)}
                  <div class="tip" aria-hidden="true">
                    <b>{b.label}</b>
                    {series.map((s, i) => (
                      <p>
                        <i class={`key s${i + 1}`} />
                        <span>{s}</span>
                        <b>{num(b.values[i])}</b>
                      </p>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
          <div class="bars-x" aria-hidden="true">
            <span>{buckets[0]?.label}</span>
            <span>{buckets.at(-1)?.label}</span>
          </div>
        </div>
      </div>
    )
  }
}

// Legend under a chart with more than one series.
export function Legend(handle: Handle<{ series: string[] }>) {
  return () => (
    <p class="legend">
      {handle.props.series.map((s, i) => (
        <span>
          <i class={`key s${i + 1}`} />
          {s}
        </span>
      ))}
    </p>
  )
}
