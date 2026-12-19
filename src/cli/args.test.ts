import { describe, expect, it } from 'vitest'

import { CliError, parseCliArgs, versionLine } from './args.ts'

function expectCliError(fn: () => unknown, key: string): CliError {
  try {
    fn()
    throw new Error('expected CliError')
  } catch (error) {
    expect(error).toBeInstanceOf(CliError)
    const cliError = error as CliError
    expect(cliError.key).toBe(key)
    return cliError
  }
}

describe('CLI parsing', () => {
  it('parses serve defaults and options', () => {
    const command = parseCliArgs([
      'serve',
      '--root',
      'docs',
      '--port',
      '9000',
      '--lang',
      'zh-CN',
      '--read-only',
      '--backup',
      '--no-render',
      '--no-script',
    ])
    expect(command.kind).toBe('serve')
    if (command.kind !== 'serve') return
    expect(command.config).toMatchObject({
      root: 'docs',
      host: '127.0.0.1',
      port: 9000,
      lang: 'zh-Hans-CN',
      readOnly: true,
      backup: true,
      renderEnabled: false,
      scriptEnabled: false,
      maxEvents: 20000,
      maxFileSize: 67108864,
      scriptTimeoutMs: 2000,
      renderMaxWidth: 1920,
      renderMaxHeight: 1080,
      renderInlineMaxBytes: 2000000,
      renderArtifactTtlMinutes: 15,
      renderTimeoutMs: 10000,
    })
  })

  it('accepts serve command default and --opt=value syntax', () => {
    const command = parseCliArgs([
      '--root=docs',
      '--port=8080',
      '--script-timeout-ms',
      '5000',
      '--render-max-width',
      '4096',
    ])
    expect(command.kind).toBe('serve')
    if (command.kind !== 'serve') return
    expect(command.config.root).toBe('docs')
    expect(command.config.port).toBe(8080)
    expect(command.config.scriptTimeoutMs).toBe(5000)
    expect(command.config.renderMaxWidth).toBe(4096)
  })

  it('parses help and version', () => {
    expect(parseCliArgs(['help', 'query', '--lang', 'ja', '--format', 'json'])).toEqual({
      kind: 'help',
      topic: 'query',
      lang: 'ja',
      format: 'json',
    })
    expect(parseCliArgs(['-h'])).toMatchObject({ kind: 'help', lang: 'en', format: 'text' })
    expect(parseCliArgs(['--version'])).toEqual({ kind: 'version' })
    expect(versionLine()).toBe('0.3.0')
  })

  it('rejects invalid options and values', () => {
    expectCliError(() => parseCliArgs(['serve']), 'cli.missingRoot')
    expectCliError(
      () => parseCliArgs(['serve', '--root', 'docs', '--port', '0']),
      'cli.invalidOption',
    )
    expectCliError(
      () => parseCliArgs(['serve', '--root', 'docs', '--script-timeout-ms', '10001']),
      'cli.invalidOption',
    )
    expectCliError(
      () => parseCliArgs(['serve', '--root', 'docs', '--render-timeout-ms', '60001']),
      'cli.invalidOption',
    )
    expectCliError(
      () => parseCliArgs(['serve', '--root', 'docs', '--host', '0.0.0.0']),
      'cli.nonLoopbackRequiresToken',
    )
    expectCliError(
      () => parseCliArgs(['serve', '--root', 'docs', '--unknown']),
      'cli.unknownOption',
    )
    expectCliError(() => parseCliArgs(['help', 'query', '--format', 'yaml']), 'cli.invalidOption')
    expectCliError(() => parseCliArgs(['bogus']), 'cli.unknownCommand')
  })

  it('allows non-loopback hosts with token', () => {
    const command = parseCliArgs([
      'serve',
      '--root',
      'docs',
      '--host',
      '0.0.0.0',
      '--token',
      'secret',
    ])
    expect(command.kind).toBe('serve')
    if (command.kind === 'serve') {
      expect(command.config.host).toBe('0.0.0.0')
      expect(command.config.token).toBe('secret')
    }
  })
})
