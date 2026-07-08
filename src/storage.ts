import type { Language } from './types'

export function loadLang(): Language {
  const v = localStorage.getItem('gc:lang')
  return v === 'python' ? 'python' : 'typescript'
}

export function saveLang(lang: Language): void {
  localStorage.setItem('gc:lang', lang)
}

export function loadDraft(slug: string, lang: Language): string | null {
  return localStorage.getItem(`gc:${slug}:${lang}:code`)
}

export function saveDraft(slug: string, lang: Language, code: string): void {
  localStorage.setItem(`gc:${slug}:${lang}:code`, code)
}

export function clearDraft(slug: string, lang: Language): void {
  localStorage.removeItem(`gc:${slug}:${lang}:code`)
}

export function isSolved(slug: string): boolean {
  return localStorage.getItem(`gc:${slug}:solved`) === '1'
}

export function markSolved(slug: string): void {
  localStorage.setItem(`gc:${slug}:solved`, '1')
}
