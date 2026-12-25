import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import packageJson from '../../package.json' with { type: 'json' }
import serverJson from '../../server.json' with { type: 'json' }
import { DEFAULT_CONFIG } from '../config.ts'
import { HelpService } from '../services/help.ts'
import { CliError, parseCliArgs, versionLine } from './args.ts'
import { startupMessage } from './startup.ts'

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
  it('prints full schemas for a named tool without needing a section flag', () => {
    const main = fileURLToPath(new URL('../main.ts', import.meta.url))
    const output = execFileSync(process.execPath, [main, 'help', 'tool:query_events'], {
      encoding: 'utf8',
      windowsHide: true,
    })
    const full = new HelpService(DEFAULT_CONFIG).getHelp(
      { topic: 'tool:query_events', section: 'all' },
      'en',
    )
    expect(output.trim()).toBe(full.content)
  })

  it('runs the Aegisub Web relay without a file root or file services', () => {
    expect(parseCliArgs(['relay'])).toEqual({
      kind: 'relay',
      config: { host: '127.0.0.1', port: 7801, lang: 'en' },
    })
    expect(parseCliArgs(['relay', '--host=::1', '--port', '9100', '--lang', 'zh-CN'])).toEqual({
      kind: 'relay',
      config: { host: '::1', port: 9100, lang: 'zh-Hans-CN' },
    })
    expect(new HelpService(DEFAULT_CONFIG).getHelp({}, 'en').content).toContain(
      'subtitle-edit-mcp relay',
    )
    expect(new HelpService(DEFAULT_CONFIG).getHelp({}, 'en').content).toContain(
      'aegisub-mcp ws://127.0.0.1:7801/ws <code>',
    )
  })

  it('requires a token when the relay binds outside loopback', () => {
    const args = ['relay', '--host', '0.0.0.0']
    expectCliError(() => parseCliArgs(args), 'cli.nonLoopbackRequiresToken')
    expectCliError(() => parseCliArgs([...args, '--token=']), 'cli.invalidOption')
    expectCliError(() => parseCliArgs([...args, '--token', '   ']), 'cli.invalidOption')
    expect(parseCliArgs([...args, '--token=secret'])).toEqual({
      kind: 'relay',
      config: { host: '0.0.0.0', port: 7801, lang: 'en', token: 'secret' },
    })
  })

  it('rejects extra relay parameters and invalid port values', () => {
    for (const flag of [
      '--root=docs',
      '--backup',
      '--read-only',
      '--no-script',
      '--no-render',
      '--max-events=5',
      '--format=json',
    ]) {
      expectCliError(() => parseCliArgs(['relay', flag]), 'cli.unknownOption')
    }
    expectCliError(() => parseCliArgs(['relay', 'docs']), 'cli.unexpectedArgument')
    for (const port of ['0', '65536', '80.5']) {
      expectCliError(() => parseCliArgs(['relay', '--port', port]), 'cli.invalidOption')
    }
  })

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
  })

  it('keeps the CLI and MCP registry versions in sync with package.json', () => {
    expect(versionLine()).toBe(packageJson.version)
    expect(serverJson.version).toBe(packageJson.version)
    expect(serverJson.packages).toContainEqual(
      expect.objectContaining({ identifier: packageJson.name, version: packageJson.version }),
    )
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

describe('server startup output', () => {
  it.each([
    ['127.0.0.1', '127.0.0.1'],
    ['0.0.0.0', '127.0.0.1'],
    ['::', '[::1]'],
    ['[::1]', '[::1]'],
    ['2001:db8::1', '[2001:db8::1]'],
    ['localhost', 'localhost'],
  ])('prints a single copyable pairing line on %s without the HTTP token', (host, address) => {
    const code = 'abcdefghijklmnopqrs_-A'
    const config = {
      ...DEFAULT_CONFIG,
      host,
      port: 8001,
      lang: 'zh-Hans-CN' as const,
      token: 'private',
    }
    const output = startupMessage(config, code)
    expect(output).not.toContain(config.token)
    expect(output.split('\n')).toEqual([
      'subtitle-edit-mcp 正在监听 http://' + address + ':8001/mcp',
      expect.stringMatching(/复制.*整行.*粘贴/),
      'aegisub-mcp ws://' + address + ':8001/ws ' + code,
      '',
    ])
  })

  it('keeps the file service startup message unchanged', () => {
    expect(startupMessage(DEFAULT_CONFIG)).toBe(
      'subtitle-edit-mcp listening on http://127.0.0.1:7801\n',
    )
  })
})
