/**
 * Storybook-style title card shown before each level ("Level 2 · The Storm"),
 * with a verse from the Bhagavad Gita. Click or tap to continue early.
 */
export function showTitleCard(ui: HTMLElement, kicker: string, title: string, seconds = 3, quote?: { text: string; ref: string }): Promise<void> {
  const el = document.createElement('div')
  el.className = 'title-card'
  const verse = quote ? `<blockquote class="title-quote">“${quote.text}”<cite>— ${quote.ref}</cite></blockquote>` : ''
  el.innerHTML = `<div class="title-card-inner"><div class="title-kicker">${kicker}</div><div class="title-main">${title}</div><div class="title-flourish">❦</div>${verse}<div class="title-tap">${quote ? 'Tap or click to begin' : ''}</div></div>`
  ui.appendChild(el)
  // Leave enough time to read the verse.
  const duration = quote ? Math.max(seconds, 6 + quote.text.length / 30) : seconds
  return new Promise((resolve) => {
    let done = false
    const close = () => {
      if (done) return
      done = true
      el.classList.add('out')
      setTimeout(() => {
        el.remove()
        resolve()
      }, 700)
    }
    el.addEventListener('click', close)
    setTimeout(close, duration * 1000)
  })
}
