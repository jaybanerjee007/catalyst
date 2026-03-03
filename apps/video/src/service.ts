import { Hono } from 'hono'
import { CatalystService } from '@catalyst/service'
import type { CatalystServiceOptions } from '@catalyst/service'
import { StreamState } from './state/stream-state.js'
import { VideoRpcServer, createRpcHandler } from './rpc/server.js'
import { createStreamsRouter } from './routes/streams.js'
import { generateMediaMTXConfig, writeMediaMTXConfig } from './media/config-writer.js'
import { MediaProcessManager } from './media/manager.js'
import { MediaMTXProcess } from './media/process.js'
import type { MediaRouteConfig, UpdateResult } from './types.js'

export class VideoService extends CatalystService {
  readonly info = { name: 'video', version: '0.0.0' }
  readonly handler = new Hono()
  private streamState = new StreamState()
  private processManager: MediaProcessManager | null = null

  constructor(options: CatalystServiceOptions) {
    super(options)
  }

  protected async onInitialize(): Promise<void> {
    const rpcServer = new VideoRpcServer(
      (config) => this.handleMediaRouteUpdate(config),
      this.streamState,
      this.telemetry
    )
    const instrumentedRpc = this.telemetry.instrumentRpc(rpcServer)
    const rpcApp = createRpcHandler(instrumentedRpc as unknown as VideoRpcServer)

    const streamsRouter = createStreamsRouter(this.streamState)

    this.handler.route('/api', rpcApp)
    this.handler.route('/video-stream', streamsRouter)

    if (this.config.video?.enabled) {
      const yaml = generateMediaMTXConfig(this.config.video, this.config.port)
      const configPath = writeMediaMTXConfig(yaml)
      const process = new MediaMTXProcess(configPath)
      this.processManager = new MediaProcessManager(process)
      await this.processManager.start()
      this.telemetry.logger.info`MediaMTX started with config at ${configPath}`
    }
  }

  private async handleMediaRouteUpdate(config: MediaRouteConfig): Promise<UpdateResult> {
    this.telemetry.logger.info`Received ${config.routes.length} remote media routes`
    this.streamState.setRemote(config.routes)
    return { success: true }
  }

  protected async onShutdown(): Promise<void> {
    if (this.processManager?.isRunning()) {
      await this.processManager.stop()
    }
  }
}
