import { VERSE } from '../dialogue/lines'

/** The verse as a small block of HTML, reused on every screen so the wording is always identical. */
export function verseHtml(className = 'verse-line'): string {
  return `<blockquote class="${className}">“${VERSE.english}”<cite>— ${VERSE.reference}</cite></blockquote>`
}

/** A quiet reminder of the verse that stays on screen while you play. */
export function addVerseRibbon(ui: HTMLElement): HTMLElement {
  const el = document.createElement('div')
  el.className = 'verse-ribbon'
  el.innerHTML = `“${VERSE.english}” <cite>— ${VERSE.reference}</cite>`
  ui.appendChild(el)
  return el
}
