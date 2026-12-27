import { URDU_DICTIONARY } from './urdu-dictionary'
import { URDU_PATTERNS } from './urdu-patterns'

function normalizeSource(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

/**
 * Returns the Urdu rendering of an English UI string, or null when no translation
 * exists. Exact phrases come from the generated dictionary; countable and
 * interpolated sentences are matched by the pattern rules.
 */
export function translateToUrdu(raw: string): string | null {
  const source = normalizeSource(raw)
  if (!source) return null

  if (Object.prototype.hasOwnProperty.call(URDU_DICTIONARY, source)) {
    const translation = URDU_DICTIONARY[source]
    if (translation && translation !== source) return translation
  }

  for (const rule of URDU_PATTERNS) {
    rule.pattern.lastIndex = 0
    const match = rule.pattern.exec(source)
    if (!match) continue
    const translation = rule.replace(match)
    if (translation && translation !== source) return translation
  }

  return null
}
