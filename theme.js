// Load before the first heading. The Studio sandbox strips external scripts and preloads.
;(() => {
  const root = document.documentElement
  const sheet = document.getElementById('theme-sheet')
  if (!sheet) return
  const key = 'felix-theme-v1'
  const system = matchMedia('(prefers-color-scheme: dark)')
  let choice = read()
  let toggle

  function read() {
    try {
      const value = localStorage.getItem(key)
      if (value === 'light' || value === 'dark') return value
    } catch {} // Private storage may be unavailable. Keep working within the page.
  }

  function render() {
    const theme = choice || (system.matches ? 'dark' : 'light')
    if (root.dataset.theme !== theme) root.dataset.theme = theme
    if (!toggle) return
    const dark = theme === 'dark'
    const zh = root.lang.startsWith('zh')
    toggle.setAttribute('aria-checked', String(dark))
    toggle.setAttribute('aria-label', zh ? '深色模式' : 'Dark mode')
    toggle.title = zh ? (dark ? '切换到浅色模式' : '切换到深色模式')
                      : (dark ? 'Switch to light mode' : 'Switch to dark mode')
  }

  function mount() {
    const header = document.querySelector('body > header')
    if (!header || !sheet.sheet || toggle) return
    toggle = document.createElement('button')
    toggle.id = 'theme-toggle'
    toggle.type = 'button'
    toggle.setAttribute('role', 'switch')
    toggle.innerHTML = '<span aria-hidden="true">' +
      '<svg class="day" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/>' +
      '<path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.2 2.2M17.6 17.6l2.2 2.2M4.2 19.8l2.2-2.2M17.6 6.4l2.2-2.2"/></svg>' +
      '<svg class="night" viewBox="0 0 24 24"><path d="M20.9 14.2A9.5 9.5 0 0 1 9.8 3.1a9.4 9.4 0 1 0 11.1 11.1Z"/>' +
      '<path d="M17 2v7M13.5 5.5h7"/></svg></span>'
    toggle.addEventListener('click', () => {
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(key, choice) } catch {}
      render()
    })
    render()
    header.append(toggle)
    new MutationObserver(render).observe(root, {attributes:true, attributeFilter:['lang']})
    system.addEventListener('change', render)
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) {
        choice = read()
        render()
      }
    })
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        choice = read()
        render()
      }
    })
  }

  render()
  // Keep the existing paper design usable if this optional stylesheet is missing.
  sheet.addEventListener('error', () => { delete root.dataset.theme }, {once:true})
  sheet.addEventListener('load', mount, {once:true})
  sheet.setAttribute('blocking', 'render')
  sheet.rel = 'stylesheet'
  document.addEventListener('DOMContentLoaded', mount, {once:true})
})()
