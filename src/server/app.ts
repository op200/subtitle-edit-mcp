import type { ServerConfig } from '../config.ts'
import { RootSandbox } from '../core/paths.ts'
import { ArtifactStore } from '../render/artifacts.ts'
import { RenderHarnessServer } from '../render/harness.ts'
import { HelpService } from '../services/help.ts'
import { RenderService } from '../services/render.ts'
import { ScriptService } from '../services/script.ts'
import { SubtitleService } from '../services/subtitles.ts'

export interface AppServices {
  config: ServerConfig
  sandbox: RootSandbox
  subtitles: SubtitleService
  render: RenderService
  artifacts: ArtifactStore
  help: HelpService
  script: ScriptService
  harness: RenderHarnessServer
}

export async function createAppServices(config: ServerConfig): Promise<AppServices> {
  const sandbox = await RootSandbox.create(config.root)
  const subtitles = new SubtitleService(config, sandbox)
  const artifacts = new ArtifactStore()
  const harness = new RenderHarnessServer()
  const render = new RenderService(config, sandbox, subtitles, artifacts, harness)
  const help = new HelpService(config)
  const script = new ScriptService(config, subtitles, render, help)
  return { config, sandbox, subtitles, render, artifacts, help, script, harness }
}

export async function closeAppServices(services: AppServices): Promise<void> {
  await services.render.close()
  await services.artifacts.clear()
}
