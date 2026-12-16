import type { Handle } from 'remix/component'

import type { Item } from '../data/queue.ts'

// One waiting item: the Dashboard "Menunggu" card and the right-rail "Antrean" panel draw the same row.
export function QueueRow(handle: Handle<{ item: Item }>) {
  return () => {
    let { item } = handle.props
    return (
      <div class="row">
        <div class="what">
          <b title={item.title} class={item.tone === 'bad' ? 'bad' : undefined}>{item.title}</b>
          <small>{item.detail}</small>
        </div>
        {item.href && item.action && (
          <a class={item.tone === 'bad' ? 'btn danger' : 'btn'} href={item.href} rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
            {item.action}
          </a>
        )}
      </div>
    )
  }
}
