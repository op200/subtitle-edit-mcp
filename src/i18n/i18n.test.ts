import { describe, expect, it } from 'vitest'

import { en, type MessageKey } from './catalogs/en.ts'
import { LOCALES, negotiateLocale, normalizeLocale, parseAcceptLanguage } from './locales.ts'
import { getCatalog, t } from './messages.ts'

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()
}

describe('locales', () => {
  it('normalizes tags to built-in locales', () => {
    expect(normalizeLocale('zh')).toBe('zh-Hans-CN')
    expect(normalizeLocale('zh-CN')).toBe('zh-Hans-CN')
    expect(normalizeLocale('zh-Hans')).toBe('zh-Hans-CN')
    expect(normalizeLocale('zh-SG')).toBe('zh-Hans-CN')
    expect(normalizeLocale('zh-TW')).toBe('zh-Hant-TW')
    expect(normalizeLocale('zh-Hant')).toBe('zh-Hant-TW')
    expect(normalizeLocale('zh-HK')).toBe('zh-Hant-TW')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale('en-GB')).toBe('en')
    expect(normalizeLocale('pt-BR')).toBe('pt')
    expect(normalizeLocale('ja')).toBe('ja')
    expect(normalizeLocale('xx-YY')).toBeUndefined()
  })

  it('negotiates explicit lang -> Accept-Language -> fallback', () => {
    expect(negotiateLocale('ja', 'zh-CN', 'en')).toBe('ja')
    expect(negotiateLocale('zh-CN', undefined, 'en')).toBe('zh-Hans-CN')
    expect(negotiateLocale(undefined, 'fr-FR, en;q=0.8', 'de')).toBe('fr')
    expect(negotiateLocale(undefined, 'ja;q=0.5, ko;q=0.9', 'en')).toBe('ko')
    expect(negotiateLocale(undefined, undefined, 'de')).toBe('de')
    expect(negotiateLocale('zz-ZZ', 'ja', 'fr')).toBe('fr')
    expect(negotiateLocale(undefined, 'zz-ZZ', 'fr')).toBe('fr')
    expect(parseAcceptLanguage('en;q=0.8, ja;q=0.9')).toEqual(['ja', 'en'])
  })
})

describe('catalogs', () => {
  it('contains every key with matching placeholders for all locales', () => {
    const keys = Object.keys(en) as MessageKey[]
    for (const locale of LOCALES) {
      const catalog = getCatalog(locale)
      for (const key of keys) {
        const value = catalog[key]
        expect(value, `${locale}.${key}`).toBeTruthy()
        expect(placeholders(String(value)), `${locale}.${key}`).toEqual(placeholders(en[key]))
      }
    }
  })

  it('localizes messages and interpolates params', () => {
    expect(t('zh-Hans-CN', 'error.NOT_FOUND')).toBe('未找到文件或目录')
    expect(t('ja', 'error.INVALID_ARGUMENT')).toBe('引数が無効です')
    expect(t('fr', 'summary.list', { count: 3 })).toContain('3')
    expect(t('de', 'warn.INLINE_DOWNSCALED', { width: 100, height: 50 })).toContain('100x50')
    expect(t('ru', 'error.RENDER_TIMEOUT')).toContain('предпросмотра')
  })
})
