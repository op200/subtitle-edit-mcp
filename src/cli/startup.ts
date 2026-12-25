import type { RelayConfig } from '../config.ts'
import { t } from '../i18n/messages.ts'

/** Only the browser pairing code belongs in the terminal. The HTTP bearer token stays private. */
export function startupMessage(
  { host, port, lang }: Pick<RelayConfig, 'host' | 'port' | 'lang'>,
  pairingCode?: string,
): string {
  let hostname = host.replace(/^\[(.+)\]$/, '$1')
  if (pairingCode) {
    if (hostname === '0.0.0.0') hostname = '127.0.0.1'
    if (hostname === '::' || hostname === '0:0:0:0:0:0:0:0') hostname = '::1'
  }
  const address = `${hostname.includes(':') ? `[${hostname}]` : hostname}:${port}`
  const url = `http://${address}${pairingCode ? '/mcp' : ''}`
  const lines = [t(lang, 'cli.serverStarted', { url })]
  if (pairingCode) {
    lines.push(t(lang, 'cli.relayPairing'), `aegisub-mcp ws://${address}/ws ${pairingCode}`)
  }
  return lines.join('\n') + '\n'
}
