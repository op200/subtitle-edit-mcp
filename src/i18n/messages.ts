import { de } from './catalogs/de.ts'
import { en, type MessageKey } from './catalogs/en.ts'
import { es } from './catalogs/es.ts'
import { fr } from './catalogs/fr.ts'
import { ja } from './catalogs/ja.ts'
import { ko } from './catalogs/ko.ts'
import { pt } from './catalogs/pt.ts'
import { ru } from './catalogs/ru.ts'
import { zhHansCN } from './catalogs/zh-Hans-CN.ts'
import { zhHantTW } from './catalogs/zh-Hant-TW.ts'
import type { Locale } from './locales.ts'

export type { MessageKey }

export type Catalog = Record<MessageKey, string>

const CATALOGS: Record<Locale, Catalog> = {
  en,
  'zh-Hans-CN': zhHansCN,
  'zh-Hant-TW': zhHantTW,
  ja,
  ko,
  fr,
  de,
  es,
  pt,
  ru,
}

export function t(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template = CATALOGS[locale][key] ?? en[key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

export function hasMessageKey(key: string): key is MessageKey {
  return Object.prototype.hasOwnProperty.call(en, key)
}

export function getCatalog(locale: Locale): Catalog {
  return { ...CATALOGS[locale] }
}
