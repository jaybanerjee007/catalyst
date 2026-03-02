import { describe, it, expect } from 'vitest'
import { VideoService } from '../src/service.js'
import type { CatalystConfig } from '@catalyst/config'

const baseConfig: CatalystConfig = {
  node: { name: 'test-node.somebiz.local.io', domains: ['somebiz.local.io'] },
  port: 3000,
}

describe('VideoService', () => {
  it('creates and initializes successfully', async () => {
    const service = await VideoService.create({ config: baseConfig })
    expect(service.state).toBe('ready')
    expect(service.info.name).toBe('video')
  })

  it('shuts down cleanly', async () => {
    const service = await VideoService.create({ config: baseConfig })
    expect(service.state).toBe('ready')
    await service.shutdown()
    expect(service.state).toBe('stopped')
  })

  it('mounts expected routes on handler', async () => {
    const service = await VideoService.create({ config: baseConfig })
    const routes = service.handler.routes
    const paths = routes.map((r) => r.path)
    expect(paths).toContain('/api')
    expect(paths.some((p) => p.startsWith('/video-stream'))).toBe(true)
  })
})
