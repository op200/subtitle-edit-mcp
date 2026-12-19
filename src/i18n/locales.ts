export const LOCALES = [
  'en',
  'zh-Hans-CN',
  'zh-Hant-TW',
  'ja',
  'ko',
  'fr',
  'de',
  'es',
  'pt',
  'ru',
] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

const EXACT_MAP: Record<string, Locale> = {
  en: 'en',
  'zh-hans-cn': 'zh-Hans-CN',
  'zh-hant-tw': 'zh-Hant-TW',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  es: 'es',
  pt: 'pt',
  ru: 'ru',
}

function matchLanguagePart(lower: string, tag: string): Locale | undefined {
  const parts = lower.split(/[-_]/).filter(Boolean)
  const primary = parts[0]
  if (!primary) return undefined
  if (primary === 'zh') {
    const rest = parts.slice(1).join('-')
    if (rest === '') return 'zh-Hans-CN'
    if (rest.includes('hant') || /(^|-)tw($|-)|(^|-)hk($|-)|(^|-)mo($|-)/.test(rest))
      return 'zh-Hant-TW'
    if (rest.includes('hans') || /(^|-)cn($|-)|(^|-)sg($|-)/.test(rest)) return 'zh-Hans-CN'
    return undefined
  }
  if (primary === 'en') return 'en'
  if (primary === 'ja') return 'ja'
  if (primary === 'ko') return 'ko'
  if (primary === 'fr') return 'fr'
  if (primary === 'de') return 'de'
  if (primary === 'es') return 'es'
  if (primary === 'pt') return 'pt'
  if (primary === 'ru') return 'ru'
  void tag
  return undefined
}

export function normalizeLocale(input: string | undefined | null): Locale | undefined {
  if (typeof input !== 'string') return undefined
  const trimmed = input.trim()
  if (!trimmed) return undefined
  const lower = trimmed.toLowerCase().replaceAll('_', '-')
  const exact = EXACT_MAP[lower]
  if (exact) return exact
  return matchLanguagePart(lower, trimmed)
}

export function parseAcceptLanguage(header: string | undefined | null): string[] {
  if (typeof header !== 'string' || !header.trim()) return []
  const entries = header.split(',').map((part, index) => {
    const segments = part.trim().split(';')
    const tag = (segments[0] ?? '').trim()
    let q = 1
    for (const segment of segments.slice(1)) {
      const match = segment.trim().match(/^q\s*=\s*([0-9.]+)$/i)
      if (match) {
        const parsed = Number(match[1])
        if (Number.isFinite(parsed)) q = parsed
      }
    }
    return { tag, q, index }
  })
  return entries
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index))
    .map((entry) => entry.tag)
}

export function negotiateLocale(
  explicitLang: string | undefined | null,
  acceptLanguage: string | undefined | null,
  fallback: Locale,
): Locale {
  if (typeof explicitLang === 'string' && explicitLang.trim()) {
    const normalized = normalizeLocale(explicitLang)
    if (normalized) return normalized
    return fallback
  }
  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    const normalized = normalizeLocale(tag)
    if (normalized) return normalized
  }
  return fallback
}
