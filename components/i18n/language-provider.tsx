'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, localeDir, type Locale } from '@/lib/i18n/locale'
import { translateToUrdu } from '@/lib/i18n/translate'

type LanguageContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider')
  return context
}

const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'] as const
const SKIP_SELECTOR =
  'script, style, noscript, textarea, code, pre, kbd, samp, svg, [data-no-translate], [translate="no"]'

type AttributeEntry = { original: string | null; translated: string }

// React can split one interpolated sentence into several adjoining text nodes, for example
// "3", " ", "items". A run groups those sibling text nodes so the whole sentence is
// translated as one unit and can be rebuilt when React changes one of the values.
type TextRun = {
  nodes: Text[]
  originals: string[]
  applied: string
}

function splitWhitespace(value: string) {
  const leading = value.match(/^\s*/)?.[0] ?? ''
  const trailing = value.match(/\s*$/)?.[0] ?? ''
  return { leading, core: value.slice(leading.length, value.length - trailing.length), trailing }
}

function isSkippable(node: Node): boolean {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement
  if (!element) return true
  return Boolean(element.closest(SKIP_SELECTOR))
}

export function LanguageProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const runs = useRef(new Set<TextRun>())
  const runByNode = useRef(new Map<Text, { run: TextRun; index: number }>())
  const attributeEntries = useRef(new Map<Element, Map<string, AttributeEntry>>())

  const trackRun = useCallback((nodes: Text[], originals: string[], applied: string) => {
    const run: TextRun = { nodes: [...nodes], originals: [...originals], applied }
    runs.current.add(run)
    nodes.forEach((node, index) => {
      runByNode.current.set(node, { run, index })
      node.nodeValue = index === 0 ? applied : ''
    })
    return run
  }, [])

  const restoreRun = useCallback((run: TextRun) => {
    run.nodes.forEach((node, index) => {
      runByNode.current.delete(node)
      if (node.isConnected) node.nodeValue = run.originals[index]
    })
    runs.current.delete(run)
  }, [])

  const reapplyRun = useCallback(
    (run: TextRun) => {
      const source = run.originals.join('')
      const { leading, core, trailing } = splitWhitespace(source)
      const translated = core ? translateToUrdu(core) : null
      if (!translated) {
        restoreRun(run)
        return
      }
      run.applied = `${leading}${translated}${trailing}`
      run.nodes.forEach((node, index) => {
        node.nodeValue = index === 0 ? run.applied : ''
      })
    },
    [restoreRun],
  )

  const translateRun = useCallback(
    (nodes: Text[]) => {
      if (!nodes.length) return
      if (nodes.some((node) => runByNode.current.has(node))) return
      if (isSkippable(nodes[0])) return

      const originals = nodes.map((node) => node.nodeValue ?? '')
      const source = originals.join('')
      const { leading, core, trailing } = splitWhitespace(source)
      const translated = core ? translateToUrdu(core) : null

      if (translated) {
        trackRun(nodes, originals, `${leading}${translated}${trailing}`)
        return
      }

      // The combined sentence had no translation. Fall back to each node on its own so
      // known words and phrases inside the run are still localized.
      for (const node of nodes) {
        if (runByNode.current.has(node) || isSkippable(node)) continue
        const raw = node.nodeValue ?? ''
        const parts = splitWhitespace(raw)
        const single = parts.core ? translateToUrdu(parts.core) : null
        if (single) trackRun([node], [raw], `${parts.leading}${single}${parts.trailing}`)
      }
    },
    [trackRun],
  )

  const translateAttributes = useCallback((element: Element) => {
    if (isSkippable(element)) return

    for (const attribute of TRANSLATABLE_ATTRIBUTES) {
      const value = element.getAttribute(attribute)
      if (!value) continue

      const existing = attributeEntries.current.get(element)?.get(attribute)
      if (existing && existing.translated === value) continue

      const translated = translateToUrdu(value)
      if (!translated || translated === value) continue

      let tracked = attributeEntries.current.get(element)
      if (!tracked) {
        tracked = new Map<string, AttributeEntry>()
        attributeEntries.current.set(element, tracked)
      }
      tracked.set(attribute, { original: value, translated })
      element.setAttribute(attribute, translated)
    }
  }, [])

  const translateElement = useCallback(
    (element: Element) => {
      if (element.matches(SKIP_SELECTOR)) return
      translateAttributes(element)

      let run: Text[] = []
      const flush = () => {
        if (run.length) {
          translateRun(run)
          run = []
        }
      }

      for (const child of Array.from(element.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          run.push(child as Text)
          continue
        }
        flush()
        if (child.nodeType === Node.ELEMENT_NODE) translateElement(child as Element)
      }
      flush()
    },
    [translateAttributes, translateRun],
  )

  const refreshParentRuns = useCallback(
    (node: Text) => {
      const parent = node.parentElement
      if (!parent || parent.matches(SKIP_SELECTOR)) return
      let run: Text[] = []
      const flush = () => {
        if (run.length) {
          translateRun(run)
          run = []
        }
      }
      for (const child of Array.from(parent.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          run.push(child as Text)
          continue
        }
        flush()
      }
      flush()
    },
    [translateRun],
  )

  useEffect(() => {
    const html = document.documentElement
    html.lang = locale
    html.dir = localeDir(locale)
    html.dataset.locale = locale

    if (locale !== 'ur') {
      for (const run of Array.from(runs.current)) restoreRun(run)
      runs.current.clear()
      runByNode.current.clear()

      for (const [element, attributes] of attributeEntries.current) {
        if (!element.isConnected) continue
        for (const [attribute, entry] of attributes) {
          if (element.getAttribute(attribute) !== entry.translated) continue
          if (entry.original === null) element.removeAttribute(attribute)
          else element.setAttribute(attribute, entry.original)
        }
      }
      attributeEntries.current.clear()
      return
    }

    translateElement(html)

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          const node = mutation.target as Text
          const tracked = runByNode.current.get(node)
          if (tracked) {
            const expected = tracked.index === 0 ? tracked.run.applied : ''
            if (node.nodeValue === expected) continue
            tracked.run.originals[tracked.index] = node.nodeValue ?? ''
            reapplyRun(tracked.run)
          } else {
            refreshParentRuns(node)
          }
        } else if (mutation.type === 'attributes') {
          translateAttributes(mutation.target as Element)
        } else if (mutation.type === 'childList') {
          const target = mutation.target
          if (target.nodeType === Node.ELEMENT_NODE) translateElement(target as Element)
        }
      }
    })

    observer.observe(html, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
    })

    return () => observer.disconnect()
  }, [locale, reapplyRun, refreshParentRuns, restoreRun, translateAttributes, translateElement])

  const setLocale = useCallback((next: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`
    setLocaleState(next)
  }, [])

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'ur' ? 'en' : 'ur')
  }, [locale, setLocale])

  const value = useMemo<LanguageContextValue>(
    () => ({ locale, setLocale, toggleLocale }),
    [locale, setLocale, toggleLocale],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
