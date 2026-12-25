#!/usr/bin/env node
import type { Server } from 'node:http'
import process from 'node:process'

import { CliError, parseCliArgs, versionLine } from './cli/args.ts'
import { startupMessage } from './cli/startup.ts'
import { DEFAULT_CONFIG, type RelayConfig } from './config.ts'
import { AppError } from './core/errors.ts'
import type { Locale } from './i18n/locales.ts'
import { t } from './i18n/messages.ts'
import { closeAppServices, createAppServices } from './server/app.ts'
import type { AppServices } from './server/app.ts'
import { createHttpServer } from './server/http.ts'
import { createRelayServer } from './server/relay.ts'
import { helpMarkdown, HelpService } from './services/help.ts'

function writeOut(text: string): void {
  process.stdout.write(text)
}

function writeErr(text: string): void {
  process.stderr.write(text)
}

function localizedCliError(error: CliError): string {
  return t(error.locale, error.key, error.params)
}

function localizedAppError(error: AppError, locale: Locale): string {
  const base = t(locale, `error.${error.code}` as never)
  const detailsKeys = Object.keys(error.details)
  if (detailsKeys.length === 0) return base
  return `${base} (${error.code}: ${JSON.stringify(error.details)})`
}

function runHelpCommand(topic: string | undefined, lang: Locale, format: 'text' | 'json'): number {
  const help = new HelpService(DEFAULT_CONFIG)
  try {
    // The CLI has no section flag. A named tool must include its input and output schemas.
    const result = help.getHelp({ topic, lang, section: 'all' }, lang)
    if (format === 'json') writeOut(`${JSON.stringify(result, null, 2)}\n`)
    else writeOut(`${helpMarkdown(result)}\n`)
    return 0
  } catch (error) {
    if (error instanceof AppError) {
      if (error.code === 'TOPIC_NOT_FOUND') {
        const requested =
          typeof error.details.topic === 'string' ? error.details.topic : (topic ?? '')
        writeErr(`${t(lang, 'cli.helpTopicMissing', { topic: requested })}\n`)
        const available = Array.isArray(error.details.availableTopics)
          ? error.details.availableTopics.filter((item): item is string => typeof item === 'string')
          : []
        if (available.length > 0) {
          writeErr(`${t(lang, 'cli.availableTopics')}: ${available.join(', ')}\n`)
        }
        return 1
      }
      writeErr(`${localizedAppError(error, lang)}\n`)
      return 1
    }
    throw error
  }
}

async function runServe(config: Parameters<typeof createAppServices>[0]): Promise<number> {
  let services: AppServices
  try {
    services = await createAppServices(config)
  } catch (error) {
    if (error instanceof AppError) {
      writeErr(`${localizedAppError(error, config.lang)}\n`)
      return 1
    }
    throw error
  }
  return runHttpServer(config, { server: createHttpServer(services), services })
}

async function runHttpServer(
  config: RelayConfig,
  app: { server: Server; services: AppServices } | ReturnType<typeof createRelayServer>,
): Promise<number> {
  const { server } = app
  const relay = 'close' in app
  const closeServices = async (): Promise<void> => {
    if (!relay) await closeAppServices(app.services).catch(() => undefined)
  }
  let shuttingDown = false
  const shutdown = (): void => {
    if (shuttingDown) return
    shuttingDown = true
    const finish = (): void => {
      void closeServices().finally(() => process.exit(0))
    }
    try {
      server.close(finish)
      // Upgraded WebSocket connections are not covered by closeAllConnections().
      if (relay) app.close()
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
    } catch {
      finish()
    }
  }
  const host = config.host.replace(/^\[(.+)\]$/, '$1')
  try {
    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error): void => {
        server.removeListener('listening', onListening)
        reject(error)
      }
      const onListening = (): void => {
        server.removeListener('error', onError)
        resolve()
      }
      server.once('error', onError)
      server.once('listening', onListening)
      server.listen(config.port, host)
    })
  } catch (error) {
    if (relay) app.close()
    await closeServices()
    const message = error instanceof Error ? error.message : String(error)
    writeErr(`[subtitle-edit-mcp] ${message}\n`)
    return 1
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
  writeOut(startupMessage(config, relay ? app.pairingCode : undefined))
  await new Promise<void>(() => undefined)
  return 0
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  let command
  try {
    command = parseCliArgs(argv)
  } catch (error) {
    if (error instanceof CliError) {
      writeErr(`${localizedCliError(error)}\n`)
      return 1
    }
    throw error
  }
  if (command.kind === 'version') {
    writeOut(`${versionLine()}\n`)
    return 0
  }
  if (command.kind === 'help') {
    return runHelpCommand(command.topic, command.lang, command.format)
  }
  if (command.kind === 'relay') {
    return runHttpServer(command.config, createRelayServer(command.config))
  }
  return runServe(command.config)
}

void main()
  .then((code) => {
    if (code !== 0) process.exitCode = code
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? (error.stack ?? error.message) : String(error)
    writeErr(`[subtitle-edit-mcp] ${message}\n`)
    process.exitCode = 1
  })
