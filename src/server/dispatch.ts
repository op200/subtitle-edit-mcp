import type { ServerConfig } from '../config.ts'
import { AppError } from '../core/errors.ts'
import type { SerializedAppError } from '../core/errors.ts'
import type { Locale } from '../i18n/locales.ts'
import { t } from '../i18n/messages.ts'
import type { ToolName } from '../tools/metadata.ts'
import type { AppServices } from './app.ts'

export interface ToolContentBlock {
  type: string
  [key: string]: unknown
}

export interface ToolSuccessPayload {
  summary: string
  structuredContent: unknown
  extraContent?: ToolContentBlock[]
}

export type ToolOutcome =
  | { isError: false; payload: ToolSuccessPayload }
  | { isError: true; error: SerializedAppError }

export function toolErrorHelpTopic(tool: ToolName, code: string): string {
  if (code === 'TOPIC_NOT_FOUND') return 'overview'
  if (code === 'QUERY_TOO_COMPLEX') return 'query'
  if (code === 'UNSUPPORTED_ENCODING') return 'encoding'
  if (
    code === 'RENDER_DISABLED' ||
    code === 'RENDERER_UNAVAILABLE' ||
    code === 'UNSUPPORTED_BACKGROUND_FORMAT' ||
    code === 'BACKGROUND_DECODE_FAILED' ||
    code === 'TIMESTAMP_OUT_OF_RANGE' ||
    code === 'RENDER_FAILED' ||
    code === 'RENDER_TIMEOUT'
  ) {
    return 'render'
  }
  if (
    code === 'SCRIPT_DISABLED' ||
    code === 'SCRIPT_ERROR' ||
    code === 'SCRIPT_TIMEOUT' ||
    code === 'SCRIPT_LIMIT_EXCEEDED'
  ) {
    return 'script'
  }
  if (tool === 'query_events' && code === 'INVALID_ARGUMENT') return 'query'
  if (tool === 'run_script' && code === 'INVALID_ARGUMENT') return 'script'
  if (code === 'STYLE_IN_USE' || code === 'REVISION_CONFLICT' || code === 'INVALID_DOCUMENT') {
    return 'tool:write_subtitle'
  }
  if (tool === 'help') return 'tool:help'
  return `tool:${tool}`
}

export function assignErrorHelpTopic(tool: ToolName, error: AppError): void {
  if (!error.helpTopic) error.helpTopic = toolErrorHelpTopic(tool, error.code)
}

export async function dispatchTool(
  tool: ToolName,
  args: Record<string, unknown>,
  services: AppServices,
  locale: Locale,
  origin: string | undefined,
): Promise<ToolSuccessPayload> {
  const config: ServerConfig = services.config
  switch (tool) {
    case 'help': {
      const result = services.help.getHelp(args, locale)
      return {
        summary: t(locale, 'summary.help', { topic: result.topic, lang: result.lang }),
        structuredContent: result,
      }
    }
    case 'list_subtitles': {
      const result = await services.subtitles.listSubtitles(args)
      return {
        summary: t(locale, 'summary.list', { count: result.files.length }),
        structuredContent: result,
      }
    }
    case 'read_subtitle': {
      const result = await services.subtitles.readSubtitle(args, locale)
      return {
        summary: t(locale, 'summary.read', {
          path: result.document.source.path,
          events: result.document.events.length,
          revision: result.document.source.revision,
        }),
        structuredContent: result,
      }
    }
    case 'query_events': {
      const result = await services.subtitles.queryEvents(args, locale)
      return {
        summary: t(locale, 'summary.query', {
          returned: result.returned,
          files: result.filesScanned,
        }),
        structuredContent: result,
      }
    }
    case 'render_preview': {
      if (!config.renderEnabled) throw new AppError('RENDER_DISABLED', {})
      const output = await services.render.renderPreview(args, locale, { origin })
      const extraContent: ToolContentBlock[] = []
      if (output.inlineImage) {
        extraContent.push({
          type: 'image',
          data: output.inlineImage.data,
          mimeType: output.inlineImage.mimeType,
          annotations: { audience: ['user', 'assistant'], priority: 0.9 },
        })
      }
      if (output.resourceLink) {
        extraContent.push({
          type: 'resource_link',
          uri: output.resourceLink.uri,
          name: output.resourceLink.name,
          mimeType: output.resourceLink.mimeType,
          description: output.resourceLink.description,
        })
      }
      return {
        summary: output.summary,
        structuredContent: output.result,
        extraContent,
      }
    }
    case 'write_subtitle': {
      const result = await services.subtitles.writeSubtitle(args, locale)
      const summary = result.noop
        ? t(locale, 'summary.write.noop', { path: result.path })
        : t(locale, 'summary.write', { path: result.path, revision: result.revision })
      return { summary, structuredContent: result }
    }
    case 'run_script': {
      if (!config.scriptEnabled) throw new AppError('SCRIPT_DISABLED', {})
      const result = await services.script.runScript(args, locale)
      return {
        summary: t(locale, 'summary.script', {
          elapsedMs: result.elapsedMs,
          hostCalls: result.hostCalls,
        }),
        structuredContent: result,
      }
    }
  }
}
