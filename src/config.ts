import packageJson from '../package.json' with { type: 'json' }
import type { Locale } from './i18n/locales.ts'

export const SERVER_NAME = 'subtitle-edit-mcp'
export const SERVER_VERSION = packageJson.version
export const MCP_PROTOCOL_VERSION = '2026-07-28'

export interface ServerConfig {
  root: string
  host: string
  port: number
  token?: string
  readOnly: boolean
  backup: boolean
  lang: Locale
  maxEvents: number
  maxFileSize: number
  scriptEnabled: boolean
  scriptTimeoutMs: number
  scriptMemoryMb: number
  renderEnabled: boolean
  renderMaxWidth: number
  renderMaxHeight: number
  renderInlineMaxBytes: number
  renderArtifactTtlMinutes: number
  renderTimeoutMs: number
}

export type RelayConfig = Pick<ServerConfig, 'host' | 'port' | 'token' | 'lang'>

export const CONFIG_LIMITS = {
  maxEventsMax: 1_000_000,
  maxFileSizeMax: 1_073_741_824,
  scriptTimeoutMsMax: 10_000,
  scriptMemoryMbMax: 256,
  renderMaxWidthMax: 4096,
  renderMaxHeightMax: 4096,
  renderTimeoutMsMax: 60_000,
  renderArtifactTtlMinutesMax: 1440,
} as const

export const DEFAULT_CONFIG: Omit<ServerConfig, 'root'> = {
  host: '127.0.0.1',
  port: 7801,
  readOnly: false,
  backup: false,
  lang: 'en',
  maxEvents: 20_000,
  maxFileSize: 67_108_864,
  scriptEnabled: true,
  scriptTimeoutMs: 2000,
  scriptMemoryMb: 32,
  renderEnabled: true,
  renderMaxWidth: 1920,
  renderMaxHeight: 1080,
  renderInlineMaxBytes: 2_000_000,
  renderArtifactTtlMinutes: 15,
  renderTimeoutMs: 10_000,
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase()
  return (
    normalized === '127.0.0.1' ||
    normalized === 'localhost' ||
    normalized === '::1' ||
    normalized === '[::1]' ||
    normalized === '0:0:0:0:0:0:0:1'
  )
}
