/** Storybook-style title card shown before each level ("Level 2 · The Storm"). */
export function showTitleCard(ui: HTMLElement, kicker: string, title: string, seconds = 3): Promise<void> {
  const el = document.createElement('div')
  el.className = 'title-card'
  el.innerHTML = `<div class="title-card-inner"><div class="title-kicker">${kicker}</div><div class="title-main">${title}</div><div class="title-flourish">❦</div></div>`
  ui.appendChild(el)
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
    setTimeout(close, seconds * 1000)
  })
}
