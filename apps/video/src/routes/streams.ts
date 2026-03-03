import { Hono } from 'hono'
import type { StreamState } from '../state/stream-state.js'

export function createStreamsRouter(streamState: StreamState): Hono {
  const app = new Hono()

  app.get('/streams', (c) => {
    // TODO (Phase 4): Bearer JWT validation + auth service ROUTE_LIST check
    const source = c.req.query('source') ?? 'all'
    const tag = c.req.query('tag')

    let streams =
      source === 'local'
        ? streamState.listLocal()
        : source === 'remote'
          ? streamState.listRemote()
          : streamState.listAll()

    if (tag) {
      streams = streams.filter((s) => s.tags.includes(tag))
    }

    return c.json({ streams })
  })

  return app
}
